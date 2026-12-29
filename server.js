const express=require('express');
const http=require('http');
const {Server}=require('socket.io');
const crypto=require('crypto');
const app=express();const server=http.createServer(app);
const io=new Server(server,{cors:{origin:true,methods:['GET','POST']}});
const rooms=new Map();
app.use(express.static(__dirname));
app.get('/health',(req,res)=>res.json({ok:true,service:'airdrop-signaling'}));
function code(){let n;do{n=String(crypto.randomInt(0,1000000)).padStart(6,'0')}while(rooms.has(n));return n}
io.on('connection',socket=>{
 socket.on('create-room',({name}={})=>{const c=code();rooms.set(c,{host:socket.id,peer:null,created:Date.now()});socket.data.room=c;socket.data.role='host';socket.join(c);socket.emit('room-created',{code:c})});
 socket.on('join-room',({code:c,name}={})=>{if(!/^\\d{6}$/.test(String(c||''))){socket.emit('room-error',{message:'Enter a valid six-digit code.'});return}const r=rooms.get(c);if(!r){socket.emit('room-error',{message:'Room not found or expired. Ask the other device for a new code.'});return}if(r.peer){socket.emit('room-error',{message:'This room already has two devices.'});return}r.peer=socket.id;socket.data.room=c;socket.data.role='peer';socket.join(c);socket.emit('joined',{code:c});io.to(r.host).emit('peer-joined',{name:String(name||'Another device').slice(0,40)})});
 socket.on('signal',data=>{const c=socket.data.room;if(!c||!rooms.has(c)||!data||typeof data!=='object')return;const r=rooms.get(c),target=socket.data.role==='host'?r.peer:r.host;if(target)io.to(target).emit('signal',data)});
 socket.on('disconnect',()=>{const c=socket.data.room;if(!c)return;const r=rooms.get(c);if(!r)return;if(r.host===socket.id){if(r.peer)io.to(r.peer).emit('peer-left');rooms.delete(c)}else if(r.peer===socket.id){r.peer=null;io.to(r.host).emit('peer-left')}});
});
const port=process.env.PORT||3000;server.listen(port,'0.0.0.0',()=>console.log('AirDrop signaling listening on '+port));
