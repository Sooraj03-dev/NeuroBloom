import Account from '@/components/account-page';

export default function Page({searchParams}:{searchParams:Promise<{next?:string;message?:string}>}) {
  return <Account params={Promise.resolve({mode:'login'})} searchParams={searchParams}/>;
}
