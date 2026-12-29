// Only link to hosted demos or dashboard-managed files.
export function mediaLinks(parent,item){
  for(const [key,label] of [['video','Watch video'],['play','Play in browser']]){
    const value=item[key]
    if(!value||!(/^(https:\/\/|assets\/uploads\/)/.test(value)))continue
    const link=document.createElement('a')
    link.href=value
    link.target='_blank'
    link.rel='noopener noreferrer'
    link.textContent=label+' ↗'
    link.className='media-link'
    parent.append(link)
  }
}
