const MODEL=process.env.GEMINI_MODEL||"gemini-2.5-flash";
module.exports=async function(req,res){
 const send=(s,b)=>{res.setHeader("Cache-Control","no-store");return res.status(s).json(b)};
 if(req.method!=="POST")return send(405,{error:"Metode tidak diizinkan."});
 try{
  const key=process.env.GEMINI_API_KEY,image=req.body?.image,q=String(req.body?.question||"").trim();
  if(!key)return send(503,{error:"GEMINI_API_KEY belum dipasang."});
  if(!image?.data||!q)return send(400,{error:"Foto dan pertanyaan wajib diisi."});
  if(Buffer.from(image.data,"base64").length>8*1024*1024)return send(400,{error:"Foto terlalu besar."});
  const prompt=`Jawab pertanyaan berdasarkan halaman kitab pada foto. Bedakan isi teks dan penjelasan. Jangan mengarang kutipan, sumber, dalil, hadis atau pendapat ulama. Jika tidak cukup konteks, katakan. Untuk hukum agama/khilafiyah, sarankan verifikasi kepada guru/ulama. Pertanyaan: ${q}`;
  const r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${encodeURIComponent(key)}`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({contents:[{role:"user",parts:[{inline_data:{mime_type:image.mimeType,data:image.data}},{text:prompt}]}],generationConfig:{temperature:.3,maxOutputTokens:3500}})});
  const d=await r.json();if(!r.ok)return send(502,{error:d.error?.message||"Gemini gagal menjawab."});
  return send(200,{answer:(d.candidates?.[0]?.content?.parts||[]).map(x=>x.text||"").join("\n")||"Belum ada jawaban."});
 }catch(e){return send(500,{error:e.message||"Kesalahan server."})}
};
