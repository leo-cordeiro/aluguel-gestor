import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
const SessionContext = createContext<{userId:string|null;loading:boolean}>({userId:null,loading:true});
export function TransferSessionProvider({children}:{children:ReactNode}) {
 const [session,setSession] = useState<{userId:string|null;loading:boolean}>({userId:null,loading:true});
 const cache = useQueryClient();
 useEffect(()=>{
  let live=true;
  supabase.auth.getUser().then(({data})=>{if(live)setSession({userId:data.user?.id??null,loading:false});});
  const {data:{subscription}}=supabase.auth.onAuthStateChange((event,s)=>{
   if(!['SIGNED_IN','SIGNED_OUT','USER_UPDATED'].includes(event))return;
   setSession({userId:s?.user.id??null,loading:false});
   if(event==='SIGNED_OUT')cache.removeQueries({queryKey:['owner-transfers']});
   else void cache.invalidateQueries({queryKey:['owner-transfers']});
  });
  return()=>{live=false;subscription.unsubscribe();};
 },[cache]);
 return <SessionContext.Provider value={session}>{children}</SessionContext.Provider>;
}
export const useTransferSession=()=>useContext(SessionContext);