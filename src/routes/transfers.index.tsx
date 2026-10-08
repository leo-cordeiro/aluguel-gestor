import { createFileRoute } from '@tanstack/react-router';
import { TransfersPage } from '@/components/transfers-ui';
export const Route = createFileRoute('/transfers/')({
 head:()=>({meta:[
  {title:'Repasses aos proprietários — Locatto'},
  {name:'description',content:'Saldo, validações e aprovação segura dos repasses aos proprietários.'},
  {property:'og:title',content:'Repasses aos proprietários — Locatto'},
  {property:'og:description',content:'Saldo, validações e aprovação segura dos repasses aos proprietários.'},
  {property:'og:type',content:'website'},
  {name:'twitter:card',content:'summary_large_image'},
 ]}),component:TransfersPage,
});