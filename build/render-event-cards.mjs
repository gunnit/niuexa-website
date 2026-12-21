// Use the same end-of-day cutoff as the event hub. Emit the badge in HTML so
// people and crawlers get the same dates, even when scripts are disabled.
export function renderEventCards(html,today,file){
 const [upcoming,past]=file.startsWith('en/')?['Upcoming','Past']:['Prossimo','Concluso'];
 const badge=/<span class="event-card__status">[^<]*<\/span>/;
 let count=0;
 const result=html.replace(/<a class="event-card(?: is-upcoming)?" [^>]*data-until="(\d{4}-\d{2}-\d{2})"[^>]*>[\s\S]*?<\/a>/g,(card,until)=>{
  if(!badge.test(card)) throw new Error(`${file}: missing event badge for ${until}`);
  count++;
  const active=until>=today;
  return card.replace(/class="event-card(?: is-upcoming)?"/,active?'class="event-card is-upcoming"':'class="event-card"')
   .replace(badge,`<span class="event-card__status">${active?upcoming:past}</span>`);
 });
 if(!count||count!==html.match(/\bdata-until=/g)?.length) throw new Error(`${file}: unexpected dated event card markup`);
 return result;
}
