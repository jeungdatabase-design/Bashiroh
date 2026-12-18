const MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";
const API = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;
const send=(res,status,body)=>{res.setHeader("Cache-Control","no-store");return res.status(status).json(body)};
module.exports=async function(req,res){
 if(req.method!=="POST")return send(res,405,{error:"Metode tidak diizinkan."});
 try{
  const key=process.env.GEMINI_API_KEY;if(!key)return send(res,503,{error:"GEMINI_API_KEY belum dipasang di Vercel."});
  const image=req.body?.image;
  if(!image?.data||!/^image\/(jpeg|png|webp)$/.test(image.mimeType||""))return send(res,400,{error:"Foto tidak valid."});
  if(Buffer.from(image.data,"base64").length>8*1024*1024)return send(res,400,{error:"Ukuran foto maksimal 8 MB."});
  const prompt=`Anda adalah pendamping kajian kitab turats untuk pembelajar Indonesia. Analisis foto ini dengan cermat. Kembalikan HANYA JSON valid.
1. Salin teks Arab asli yang terlihat, jangan menebak bagian kabur; tandai [tidak terbaca].
2. Buat versi teks yang sama dengan syakal lengkap: fathah, kasrah, dhammah, sukun, tasydid, tanwin. Tentukan harakat dari konteks dan kaidah; jangan menambah/mengubah kata. Jika ambigu, pilih bacaan terkuat dan sebutkan keraguan. Untuk arabic_vocalized, pecah teks menjadi beberapa paragraf sesuai jeda/gagasan pada halaman; WAJIB pisahkan setiap paragraf dengan baris baru (newline), jangan satukan seluruh teks Arab menjadi satu baris panjang.
3. Terjemahkan seluruh teks yang terbaca secara setia ke bahasa Indonesia. WAJIB susun hasil terjemahan menjadi paragraf-paragraf pendek yang alami (sekitar 2–4 kalimat per paragraf), mengikuti pergantian gagasan dalam teks. Pisahkan setiap paragraf dengan satu baris kosong (\n\n). Jangan jadikan satu blok teks panjang dan jangan memotong kalimat secara sembarangan.
4. Jelaskan kandungan secara mendalam dan runtut dalam beberapa paragraf pendek yang nyaman dibaca di layar HP. Setiap paragraf membahas satu gagasan; pisahkan dengan satu baris kosong. Jelaskan istilah penting dan konteksnya tanpa mengarang.
5. Uraikan hikmah dan penerapan sehari-hari dalam paragraf pendek yang terpisah dan mudah dipindai, tanpa memaksakan kesimpulan.
6. Jangan mengarang nama kitab, pengarang, hadis, sanad, dalil, atau pendapat ulama. Masalah hukum/khilafiyah harus diverifikasi kepada guru/ulama.
JSON: {"arabic_text":"teks asli","arabic_vocalized":"teks bersyakal","translation":"terjemahan","explanation":"penjelasan","lessons":"hikmah","cautions":"catatan ketidakpastian"}. Jika bukan halaman kitab atau tidak terbaca, nyatakan dengan jujur.`;
  const r=await fetch(`${API}?key=${encodeURIComponent(key)}`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({contents:[{role:"user",parts:[{inline_data:{mime_type:image.mimeType,data:image.data}},{text:prompt}]}],generationConfig:{temperature:.2,maxOutputTokens:7000}})});
  const d=await r.json();if(!r.ok)return send(res,r.status===429?429:502,{error:d.error?.message||"Gemini gagal memproses foto."});
  const raw=(d.candidates?.[0]?.content?.parts||[]).map(x=>x.text||"").join("\n").trim();
  const clean=raw.replace(/^```json\s*/i,"").replace(/\s*```$/,"");
  const match=clean.match(/\{[\s\S]*\}/);if(!match)throw new Error("Jawaban AI tidak berbentuk JSON.");
  return send(res,200,JSON.parse(match[0]));
 }catch(e){return send(res,500,{error:e.message||"Kesalahan server."})}
};
