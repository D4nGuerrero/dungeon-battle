import {Server,routePartykitRequest,type Connection} from 'partyserver';
import {fresh,apply,addPlayer,depart,botAction,type State,type Action} from './game/engine';
interface Env {DungeonRoom:DurableObjectNamespace;ASSETS:Fetcher}
type Saved={state:State;tokens:Record<string,string>};
export class DungeonRoom extends Server<Env>{
  static options={hibernate:false};
  private state=fresh();
  private tokens:Record<string,string>={};
  private sessions=new Map<string,string>();
  private queue:Promise<unknown>=Promise.resolve();
  async onStart(){const saved=await this.ctx.storage.get<Saved>('game-v2');if(saved){this.state=saved.state;this.tokens=saved.tokens;for(const p of this.state.players)if(!p.bot)p.online=false;}}
  private serialize(task:()=>Promise<void>){const next=this.queue.then(task,task);this.queue=next.catch(()=>{});return next;}
  private async publish(){await this.ctx.storage.put('game-v2',{state:this.state,tokens:this.tokens});for(const conn of this.getConnections())if(this.sessions.has(conn.id))conn.send(JSON.stringify({type:'state',state:this.state}));const bot=botAction(this.state);if(bot)await this.ctx.storage.setAlarm(Date.now()+700);else await this.ctx.storage.deleteAlarm();}
  async onMessage(conn:Connection,message:string|ArrayBuffer){return this.serialize(async()=>{try{
    if(typeof message!=='string'||message.length>4096)throw Error('Invalid message');
    const a=JSON.parse(message);
    if(!a||typeof a.type!=='string')throw Error('Invalid action');
    if(a.type==='join'){
      if(typeof a.token!=='string'||!/^[0-9a-f-]{36}$/i.test(a.token))throw Error('Invalid session');
      let id=Object.keys(this.tokens).find(id=>this.tokens[id]===a.token);
      if(id&&!this.state.players.some(p=>p.id===id)){delete this.tokens[id];id=undefined;}
      if(!id){if(typeof a.name!=='string')throw Error('Enter your name');id=crypto.randomUUID();addPlayer(this.state,id,a.name);this.tokens[id]=a.token;}
      for(const [cid,pid] of this.sessions)if(pid===id&&cid!==conn.id){this.sessions.delete(cid);this.getConnection(cid)?.close(4001,'Session replaced');}
      this.sessions.set(conn.id,id);this.state.players.find(p=>p.id===id)!.online=true;if(!this.state.players.some(p=>p.id===this.state.host&&p.online&&!p.bot))this.state.host=id;conn.send(JSON.stringify({type:'joined',id}));await this.publish();return;
    }
    const id=this.sessions.get(conn.id);if(!id)throw Error('Join first');
    if(a.type==='leave'){depart(this.state,id);this.sessions.delete(conn.id);this.transferHost();await this.publish();return;}
    if(a.type==='ping'){conn.send(JSON.stringify({type:'pong'}));return;}
    if(a.expectedSeq!==this.state.seq)throw Error('Game changed. Check the updated state and try again.');this.state=apply(this.state,id,a as Action);await this.publish();conn.send(JSON.stringify({type:'ack',requestId:a.requestId}));
  }catch(e){conn.send(JSON.stringify({type:'error',message:e instanceof Error?e.message:'Action failed'}));}});}
  async onClose(conn:Connection){return this.serialize(async()=>{const id=this.sessions.get(conn.id);this.sessions.delete(conn.id);if(!id||[...this.sessions.values()].includes(id))return;const p=this.state.players.find(p=>p.id===id);if(p){p.online=false;this.transferHost();await this.publish();}});}
  private transferHost(){if(!this.state.players.some(p=>p.id===this.state.host&&p.online&&!p.bot)){const next=this.state.players.find(p=>p.online&&!p.bot);if(next)this.state.host=next.id;}}
  async onAlarm(){return this.serialize(async()=>{const bot=botAction(this.state);if(bot){try{this.state=apply(this.state,bot.id,bot.action);await this.publish();}catch(e){console.error('Bot action failed',e);}}});}
}
export default {async fetch(request:Request,env:Env){const url=new URL(request.url);if(url.pathname.startsWith('/parties/')){if(!/^\/parties\/dungeon-room\/[a-z0-9-]{3,32}$/.test(url.pathname))return new Response('Invalid room',{status:400});const origin=request.headers.get('Origin');if(origin&&origin!==url.origin&&origin!=='http://localhost:5173'&&origin!=='http://127.0.0.1:5173')return new Response('Forbidden',{status:403});return await routePartykitRequest(request,env)??new Response('Room not found',{status:404});}return env.ASSETS.fetch(request);}};
