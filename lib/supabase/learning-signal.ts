import type { RealtimeChannel } from '@supabase/supabase-js';
import { browserClient } from './browser';

type Listener = (signal:'changed'|'connected'|'disconnected')=>void;
type Subscription = {
  channel:RealtimeChannel|null;
  listeners:Set<Listener>;
  connected:boolean;
  disconnectTimer?:ReturnType<typeof setTimeout>;
  closing:boolean;
};

const subscriptions = new Map<string,Subscription>();

function connect(topic:string, subscription:Subscription) {
  const db=browserClient();
  const channel=db.channel(topic,{config:{private:true}})
    .on('broadcast',{event:'changed'},()=>subscription.listeners.forEach(listener=>listener('changed')));
  subscription.channel=channel;
  void db.realtime.setAuth().then(()=>{
    if(subscription.channel!==channel||subscription.closing)return;
    channel.subscribe(status=>{
      if(subscription.closing||subscription.channel!==channel)return;
      subscription.connected=status==='SUBSCRIBED';
      subscription.listeners.forEach(listener=>listener(subscription.connected?'connected':'disconnected'));
    });
  }).catch(()=>subscription.listeners.forEach(listener=>listener('disconnected')));
}

export function subscribeToLearningSignal(topic:string,listener:Listener) {
  let subscription=subscriptions.get(topic);
  if(!subscription) {
    subscription={channel:null,listeners:new Set(),connected:false,closing:false};
    subscriptions.set(topic,subscription);
  }
  const active=subscription;
  clearTimeout(active.disconnectTimer);
  active.listeners.add(listener);
  if(!active.channel&&!active.closing)connect(topic,active);
  else if(active.connected&&!active.closing)listener('connected');
  return ()=>{
    active.listeners.delete(listener);
    if(active.listeners.size||active.closing)return;
    active.disconnectTimer=setTimeout(async()=>{
      active.closing=true;
      if(active.channel)await browserClient().removeChannel(active.channel);
      active.channel=null;
      active.closing=false;
      active.connected=false;
      if(active.listeners.size)connect(topic,active);
      else subscriptions.delete(topic);
    },300);
  };
}
