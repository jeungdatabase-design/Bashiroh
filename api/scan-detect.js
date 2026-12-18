const MODEL=process.env.GEMINI_MODEL||"gemini-2.5-flash";
const API=`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;
const send=(res,status,body)=>{res.setHeader("Cache-Control","no-store");return res.status(status).json(body)};
module.exports=async function(req,res){
 if(req.method!=="POST")return send(res,405,{error:"Metode tidak diizinkan."});
 try{
  const key=process.env.GEMINI_API_KEY;if(!key)return send(res,503,{error:"GEMINI_API_KEY belum dipasang di Vercel."});
  const image=req.body?.image;if(!image?.data||!/^image\/(jpeg|png|webp)$/.test(image.mimeType||""))return send(res,400,{error:"Gambar pemindaian tidak valid."});
  if(Buffer.from(image.data,"base64").length>8*1024*1024)return send(res,400,{error:"Ukuran gambar maksimal 8 MB."});
  const prompt=`Anda adalah sistem visi komputer untuk pemindai dokumen. Analisis gambar kamera ini dan temukan EMPAT sudut terluar SATU HALAMAN kitab/kertas yang paling jelas terlihat. Jika buku terbuka menampilkan dua halaman, pilih halaman yang paling utuh dan paling banyak teksnya (boleh halaman kiri atau kanan), jangan gabungkan kedua halaman menjadi satu bidang. Jawab HANYA JSON valid dengan skema:
{"found":true,"corners":[{"x":0.1,"y":0.1},{"x":0.9,"y":0.1},{"x":0.9,"y":0.9},{"x":0.1,"y":0.9}],"quality":"good","message":"Halaman terdeteksi"}
Koordinat x dan y dinormalisasi 0 sampai 1 terhadap seluruh gambar, urutan sudut: kiri-atas, kanan-atas, kanan-bawah, kiri-bawah. Sudut harus mengikuti tepi fisik kertas, bukan bingkai kamera, garis lipatan tengah buku, meja, atau bayangan. Pastikan keempat sudut membentuk satu bidang halaman yang sama dan tidak saling menyilang. Jika halaman tidak terlihat utuh atau tidak dapat dipastikan, found=false, corners=[], quality="poor", dan jelaskan alasannya dalam message. Jangan mengarang sudut.`;
  const r=await fetch(`${API}?key=${encodeURIComponent(key)}`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({contents:[{role:"user",parts:[{inline_data:{mime_type:image.mimeType,data:image.data}},{text:prompt}]}],generationConfig:{temperature:0.1,responseMimeType:"application/json",maxOutputTokens:700}})});
  const d=await r.json();if(!r.ok)return send(res,r.status===429?429:502,{error:d.error?.message||"AI pemindai tidak dapat memproses gambar."});
  const raw=(d.candidates?.[0]?.content?.parts||[]).map(x=>x.text||"").join("").trim();const out=JSON.parse(raw);
  if(out.found&&(!Array.isArray(out.corners)||out.corners.length!==4||out.corners.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y)||p.x<0||p.x>1||p.y<0||p.y>1)))return send(res,200,{found:false,corners:[],quality:"poor",message:"Sudut halaman belum dapat dipastikan. Silakan ambil ulang dengan seluruh tepi halaman terlihat."});
  return send(res,200,out);
 }catch(e){return send(res,500,{error:e.message||"Kesalahan pemindai AI."})}
};