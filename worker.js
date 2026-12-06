const OWNER = "amirmohamd3899-lgtm";
const REPO = "amirbat";
const ASSET_NAME = "Amir-iOS.mcaddon";

function cors(origin) {
  return {
    "Access-Control-Allow-Origin": origin || "*",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin"
  };
}
function json(data, status, origin) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {...cors(origin), "Content-Type":"application/json; charset=utf-8",
      "Cache-Control":"no-store"}
  });
}
async function gh(path, env, options={}) {
  return fetch("https://api.github.com" + path, {
    ...options,
    headers: {
      "Authorization": "Bearer " + env.GITHUB_TOKEN,
      "Accept": "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "Amir-iOS-Publisher",
      ...(options.headers || {})
    }
  });
}
export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "*";
    if(request.method === "OPTIONS")
      return new Response(null,{status:204,headers:cors(origin)});

    const url = new URL(request.url);
    if(request.method === "GET" && url.pathname === "/status"){
      const r = await gh(`/repos/${OWNER}/${REPO}/releases/latest`,env);
      if(r.status === 404) return json({version:"هنوز نسخه‌ای منتشر نشده",download_url:null},200,origin);
      if(!r.ok) return json({error:"دریافت اطلاعات GitHub ناموفق بود."},502,origin);
      const release = await r.json();
      const asset = (release.assets || []).find(x=>x.name===ASSET_NAME);
      return json({
        version: release.name || release.tag_name,
        note: release.body || "",
        download_url: asset ? asset.browser_download_url : null
      },200,origin);
    }

    if(request.method === "POST" && url.pathname === "/publish"){
      if(!env.ADMIN_PASSWORD || !env.GITHUB_TOKEN)
        return json({error:"تنظیمات امن Worker کامل نشده است."},500,origin);
      let form;
      try { form = await request.formData(); }
      catch { return json({error:"فرم ارسالی معتبر نیست."},400,origin); }

      const password = String(form.get("password") || "");
      if(password !== env.ADMIN_PASSWORD)
        return json({error:"رمز مدیریت اشتباه است."},401,origin);

      const version = String(form.get("version") || "").trim();
      const file = form.get("file");
      if(!version || !file || typeof file.arrayBuffer !== "function")
        return json({error:"شماره نسخه و فایل مود لازم است."},400,origin);
      if(!file.name.toLowerCase().endsWith(".mcaddon"))
        return json({error:"فقط فایل MCADDON مجاز است."},400,origin);
      if(file.size > 90 * 1024 * 1024)
        return json({error:"حجم فایل باید کمتر از 90 مگابایت باشد."},413,origin);

      const tag = "v" + version.replace(/[^a-zA-Z0-9._-]/g,"-");
      const releasePath = `/repos/${OWNER}/${REPO}/releases/tags/${encodeURIComponent(tag)}`;
      let releaseResponse = await gh(releasePath,env);
      let release;
      if(releaseResponse.status === 404){
        releaseResponse = await gh(`/repos/${OWNER}/${REPO}/releases`,env,{
          method:"POST",
          headers:{"Content-Type":"application/json"},
          body:JSON.stringify({
            tag_name:tag, name:version, body:"نسخه منتشرشده " + version,
            draft:false, prerelease:false
          })
        });
      } else if(releaseResponse.ok) {
        release = await releaseResponse.json();
        releaseResponse = await gh(`/repos/${OWNER}/${REPO}/releases/${release.id}`,env,{
          method:"PATCH",
          headers:{"Content-Type":"application/json"},
          body:JSON.stringify({name:version,body:"نسخه منتشرشده " + version,draft:false,prerelease:false})
        });
      }
      if(!releaseResponse.ok)
        return json({error:"ساخت یا به‌روزرسانی Release در GitHub ناموفق بود."},502,origin);
      release = await releaseResponse.json();

      // اگر همین نسخه قبلاً فایل داشته، دارایی قبلی حذف می‌شود.
      const assetsResponse = await gh(`/repos/${OWNER}/${REPO}/releases/${release.id}/assets`,env);
      if(!assetsResponse.ok) return json({error:"خواندن فایل‌های Release ناموفق بود."},502,origin);
      const assets = await assetsResponse.json();
      const old = assets.find(x=>x.name===ASSET_NAME);
      if(old){
        const del = await gh(`/repos/${OWNER}/${REPO}/releases/assets/${old.id}`,env,{method:"DELETE"});
        if(!del.ok) return json({error:"حذف فایل قبلی ناموفق بود."},502,origin);
      }

      const bytes = await file.arrayBuffer();
      const uploadUrl = `https://uploads.github.com/repos/${OWNER}/${REPO}/releases/${release.id}/assets?name=${encodeURIComponent(ASSET_NAME)}`;
      const upload = await fetch(uploadUrl,{
        method:"POST",
        headers:{
          "Authorization":"Bearer "+env.GITHUB_TOKEN,
          "Accept":"application/vnd.github+json",
          "X-GitHub-Api-Version":"2022-11-28",
          "Content-Type":"application/octet-stream",
          "User-Agent":"Amir-iOS-Publisher"
        },
        body:bytes
      });
      if(!upload.ok) return json({error:"بارگذاری فایل در GitHub ناموفق بود."},502,origin);
      return json({ok:true,version,download_url:`https://github.com/${OWNER}/${REPO}/releases/latest/download/${ASSET_NAME}`},200,origin);
    }
    return json({error:"مسیر پیدا نشد."},404,origin);
  }
};
