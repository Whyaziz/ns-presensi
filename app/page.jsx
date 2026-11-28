import Shell from './Shell';
import Participants from './Participants';
export default async function Page({searchParams}) {return <Shell message={(await searchParams).login}><Participants/></Shell>;}
