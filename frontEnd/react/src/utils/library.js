import authorized from './authorizedGuides.json' with {type:'json'}
import who from './whoGuides.json' with { type:'json' }

const base = 'https://assets.openstax.org/oscms-prodcms/media/documents/'
const openStax = { publisher:'OpenStax, Rice University', license:'CC BY-NC-SA 4.0' }
export const openGuides = [
    {
        id:'headache2019', file:'headache.pdf', bytes:4029171, pageCount:52,
        hash:'f33f6843ff9fed2e585808cfb7f3dff20793a7f7ae3e2410c85f161cbf628802',
        title:'Aids to management of headache disorders in primary care (2nd edition, 2019)',
        publisher:'Steiner et al.', license:'CC BY 4.0',
        url:'https://link.springer.com/content/pdf/10.1186/s10194-018-0899-2.pdf',
        ranges:[[5,12],[25,27]],
        label:{en:'Headache in primary care',bn:'প্রাথমিক সেবায় মাথাব্যথা'},
    },
    {
        ...openStax, id:'9781961584402', file:'Medical-Surgical_Nursing-WEB.pdf', bytes:72785345, pageCount:1557,
        hash:'b91956fbef2a405f3c31a2cf19481df9d6b404bddbeb567f2012035a32ff868a',
        title:'Medical-Surgical Nursing (2024)', url:base+'Medical-Surgical_Nursing-WEB.pdf',
        ranges:[[201,213],[359,371],[659,725],[779,794],[799,831]],
        label:{en:'Pain, respiratory, neurological and digestive disorders',bn:'ব্যথা, শ্বাসতন্ত্র, স্নায়ু ও পরিপাকতন্ত্র'},
    },
    {
        ...openStax, id:'9781961584419', file:'Fundamentals_of_Nursing_-_WEB.pdf', bytes:96583335, pageCount:1961,
        hash:'3818e4964b45513119d676c06e5dc3e81cb4424ae8db53891bff2619773a1cb9',
        title:'Fundamentals of Nursing (2024)', url:base+'Fundamentals_of_Nursing_-_WEB.pdf',
        ranges:[[127,136],[169,195]],
        label:{en:'Primary care, wellness and prevention',bn:'প্রাথমিক স্বাস্থ্যসেবা ও রোগ প্রতিরোধ'},
    },
]
export const personal = {
    id:'gale2ab', file:'Medical_book.pdf', bytes:16127037, pageCount:637,
    hash:'753cd53b7a3020bbd91f05629b0e3ddcfb6a114d7bbedb22c2298b66f5dd00cc',
    title:'The Gale Encyclopedia of Medicine, 2nd ed., Vol. 1 (A–B)',
    publisher:'Gale', license:'Personal copy', ranges:[[15,637]],
    label:{en:'Personal reference · older edition',bn:'ব্যক্তিগত বই · পুরোনো সংস্করণ'},
}
export const library = [...who,...openGuides,personal,...authorized]
export const titleFor = guide => [guide.publisher ?? 'WHO',guide.title,guide.license ?? 'CC BY-NC-SA 3.0 IGO'].join(' · ')
export const selectedPage = (guide,n) => Number.isInteger(n) && n>0 && n<=guide.pageCount &&
    (!guide.ranges || guide.ranges.some(([first,last])=>n>=first && n<=last))
