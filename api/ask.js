const MODEL=process.env.GEMINI_MODEL||"gemini-2.5-flash";
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
module.exports=async function(req,res){
 const send=(s,b)=>{res.setHeader("Cache-Control","no-store");return res.status(s).json(b)};
 if(req.method!=="POST")return send(405,{error:"Metode tidak diizinkan."});
 try{
  const key=process.env.GEMINI_API_KEY,image=req.body?.image,q=String(req.body?.question||"").trim();
  if(!key)return send(503,{error:"Layanan AI belum dikonfigurasi. Silakan hubungi pengelola."});
  if(!image?.data||!q)return send(400,{error:"Foto dan pertanyaan wajib diisi."});
  if(Buffer.from(image.data,"base64").length>8*1024*1024)return send(400,{error:"Ukuran foto terlalu besar. Silakan gunakan foto yang lebih kecil."});
  const prompt=`Jawab pertanyaan berdasarkan halaman kitab pada foto. Pertanyaan dapat merujuk pada bagian atau paragraf dari hasil kajian halaman ini. Gunakan konteks teks kitab yang terlihat pada foto dan pengetahuan bahasa/keilmuan yang relevan. Bedakan isi teks dan penjelasan. Jawab dalam bahasa Indonesia yang jelas, hangat, mendalam, dan bertahap. Jangan mengarang kutipan, sumber, dalil, hadis atau pendapat ulama. Jika tidak cukup konteks atau tulisan tidak terbaca, katakan dengan jujur. Untuk hukum agama/khilafiyah, sarankan verifikasi kepada guru/ulama. Pertanyaan pengguna: ${q}`;
  const body={contents:[{role:"user",parts:[{inline_data:{mime_type:image.mimeType,data:image.data}},{text:prompt}]}],generationConfig:{temperature:.3,maxOutputTokens:3500}};
  let lastStatus=0,lastMessage="";
  for(let attempt=0;attempt<3;attempt++){
   let r,d;
   try{
    r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${encodeURIComponent(key)}`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
    d=await r.json();
   }catch(e){lastStatus=503;lastMessage=e.message||"";if(attempt<2){await wait(650*(attempt+1));continue}break}
   if(r.ok){
    const answer=(d.candidates?.[0]?.content?.parts||[]).map(x=>x.text||"").join("\n").trim();
    if(answer)return send(200,{answer});
    return send(502,{error:"AI belum menghasilkan jawaban. Silakan kirim ulang pertanyaan."});
   }
   lastStatus=r.status;lastMessage=d.error?.message||"";
   if(![429,500,502,503,504].includes(r.status))break;
   if(attempt<2)await wait(700*(attempt+1));
  }
  if(lastStatus===429||lastStatus===503||lastStatus===500||lastStatus===502||lastStatus===504)
   return send(503,{error:"Layanan AI sedang ramai. Bashiroh sudah mencoba menghubungkan kembali, tetapi belum berhasil. Tunggu sebentar lalu kirim ulang pertanyaan."});
  return send(502,{error:"Pertanyaan belum dapat diproses. Silakan coba kembali."});
 }catch(e){return send(500,{error:"Terjadi kendala saat memproses pertanyaan. Silakan coba kembali."})}
};
