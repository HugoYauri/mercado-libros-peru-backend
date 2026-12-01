import assert from 'node:assert/strict';
const base=process.env.API_URL || 'http://localhost:3000';
async function req(path,method='GET',body,token,expected=200){
 const r=await fetch(base+path,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{})},...(body?{body:JSON.stringify(body)}:{})});
 const data=await r.json(); assert.equal(r.status,expected,JSON.stringify(data));return data;
}
const rosa=(await req('/api/auth/ingresar','POST',{correo:'rosa.quispe@aloe.ulima.edu.pe',clave:'Rosa2026!'})).token;
const diego=(await req('/api/auth/ingresar','POST',{correo:'diego.salazar@aloe.ulima.edu.pe',clave:'Diego2026!'})).token;
const cat=await req('/api/catalogos');
const payload={title:'Libro universitario prueba HU2 '+Date.now(),description:'Descripción completa del libro para pruebas de integración.',course:'Cálculo',category:cat.categorias[0],condition:cat.condiciones[0],price:50,minimum:30,acceptsOffers:true,status:'Publicado',fotos:['/imagenes/libro.svg','https://example.com/libro.png']};
const ids=[];
try {
 await req('/api/avisos','POST',{...payload,price:-1},rosa,400);
 await req('/api/avisos','POST',{...payload,minimum:51},rosa,400);
 await req('/api/avisos','POST',{...payload,fotos:[]},rosa,400);
 await req('/api/avisos','POST',{...payload,title:'X'},rosa,400);
 const {id}=await req('/api/avisos','POST',payload,rosa,201);ids.push(id);
 const path='/api/avisos/'+id;
 assert.equal((await req(path)).price,50);
 await req(path,'PUT',{...payload,price:60},diego,403);
 const fotos=[...payload.fotos].reverse();
 await req(path,'PUT',{...payload,price:60,fotos},rosa);
 assert.deepEqual((await req(path)).fotos,fotos);
 assert.equal((await req(path)).price,60);
 await req(path+'/duplicar','POST',undefined,diego,403);
 const copia=await req(path+'/duplicar','POST',undefined,rosa,201);ids.push(copia.id);
 const propio=(await req('/api/avisos/mis','GET',undefined,rosa)).find(a=>a.id===copia.id);
 assert.equal(propio.status,'Borrador');assert.deepEqual(propio.fotos,fotos);
 await req('/api/avisos/'+copia.id,'GET',undefined,undefined,404);
 await req(path+'/estado','PATCH',{estado:'Pausado'},rosa);
 await req(path,'GET',undefined,undefined,404);
 await req(path+'/estado','PATCH',{estado:'Publicado'},rosa);
 await req(path+'/estado','PATCH',{estado:'Inventado'},rosa,400);
 await req(path+'/estado','PATCH',{estado:'Eliminado'},rosa);
 await req(path,'GET',undefined,undefined,404);
 assert.ok(!(await req('/api/avisos/mis','GET',undefined,rosa)).some(a=>a.id===id));
 console.log('HU2: todas las verificaciones de integración pasaron.');
} finally { for(const id of ids) await fetch(base+'/api/avisos/'+id+'/estado',{method:'PATCH',headers:{'Content-Type':'application/json',Authorization:'Bearer '+rosa},body:JSON.stringify({estado:'Eliminado'})}); }
