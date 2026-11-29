import Account from '@/components/account-page';

export default function Page({searchParams}:{searchParams:Promise<{next?:string;message?:string}>}) {
  return <Account params={Promise.resolve({mode:'reset-password'})} searchParams={searchParams}/>;
}
