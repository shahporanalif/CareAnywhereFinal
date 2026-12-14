import data from './healthData.json' with { type: 'json' }

export const { series, totals, date } = data
export const demoUrl = 'https://physionet.org/content/mimic-iv-demo/2.2/'
export const labels = {
    en: {
        title: 'Health statistics', indicator: 'WHO Bangladesh · Indicator', year: 'Year',
        fields: ['Patients','Admissions','Diagnosis records','Lab records','Prescription records','Selected vital sign records'],
        note: 'Population statistics and demo counts cannot diagnose an individual.',
        scope: 'MIMIC-IV Demo 2.2 · Processed totals only',
        missing: 'No matching observation in the offline Bangladesh data. Try “WHO Bangladesh life expectancy 2023”.',
        demoHelp: 'Only totals are available. Try “MIMIC demo patient count”.',
        unknown: 'Unit unspecified', all: 'All', empty: 'Missing', source: 'Source',
        groups: ['Both sexes','Female','Male','Under 5','Age 30–69','Age 18+','Age 30+','All wealth groups','Wealth quintile'],
    },
    bn: {
        title: 'স্বাস্থ্য পরিসংখ্যান', indicator: 'WHO বাংলাদেশ · সূচক', year: 'বছর',
        fields: ['রোগী','হাসপাতালে ভর্তি','রোগ নির্ণয়ের রেকর্ড','ল্যাব রেকর্ড','প্রেসক্রিপশন রেকর্ড','নির্বাচিত শারীরিক পরিমাপের রেকর্ড'],
        note: 'জনসংখ্যার পরিসংখ্যান ও ডেমোর সংখ্যা দিয়ে ব্যক্তির রোগ নির্ণয় করা যায় না।',
        scope: 'MIMIC-IV Demo 2.2 · শুধু প্রক্রিয়াজাত মোট সংখ্যা',
        missing: 'বাংলাদেশের অফলাইন ডেটায় মিল পাওয়া যায়নি। লিখে দেখুন “WHO বাংলাদেশ গড় আয়ু ২০২৩”।',
        demoHelp: 'শুধু মোট সংখ্যা দেখা যাবে। যেমন “MIMIC ডেমোতে কতজন রোগী?”',
        unknown: 'একক উল্লেখ নেই', all: 'সকল', empty: 'তথ্য নেই', source: 'উৎস',
        groups: ['উভয় লিঙ্গ','নারী','পুরুষ','৫ বছরের কম','বয়স ৩০–৬৯','বয়স ১৮+','বয়স ৩০+','সব সম্পদ স্তর','সম্পদ স্তর'],
    },
}

const keys = ['SEX_BTSX','SEX_FMLE','SEX_MLE','AGEGROUP_YEARSUNDER5','AGEGROUP_YEARS30-69','AGEGROUP_YEARS18-PLUS','AGEGROUP_YEARS30-PLUS','WEALTHQUINTILE_TOTL']
export function describe(row, t) {
    const groups = row[2].map(key => {
        if (/^WEALTHQUINTILE_WQ[1-5]$/.test(key)) return t.groups[8] + ' ' + key.at(-1)
        return t.groups[keys.indexOf(key)] ?? key
    })
    return (groups.join(' · ') || t.all) + ' — ' + (row[1] ?? t.empty)
}

export function demoRows(t) {
    return Object.values(totals).map((value,i) => t.fields[i] + ' — ' + value.toLocaleString('en-US'))
}

function indicator(q) {
    const direct = series.find(s => q.includes(s.code.toLowerCase()))
    if (direct) return direct.code
    if (/life expectancy|gor ayu|আয়ু|আয়ু/.test(q)) return 'WHOSIS_000001'
    if (/malaria|ম্যালেরিয়া|ম্যালেরিয়া/.test(q)) return /death|mortality|মৃত্যু/.test(q) ? 'MALARIA_EST_DEATHS' : 'MALARIA_EST_INCIDENCE'
    if (/tuberculosis|\btb\b|যক্ষ্মা|যক্ষা/.test(q)) return 'MDG_0000000020'
    if (/diabet|ডায়াবেটিস|ডায়াবেটিস/.test(q)) return 'NCD_DIABETES_PREVALENCE_AGESTD'
    if (/maternal|মাতৃ/.test(q)) return 'MDG_0000000026'
    if (/under.?5|under.five|শিশুমৃত্যু/.test(q)) return 'MDG_0000000007'
    if (/ischaemic|ischemic/.test(q)) return q.includes('daly') ? 'SA_0000001425' : 'SA_0000001444'
    if (/ncd mortality/.test(q)) return 'NCDMORT3070'
}

export function statistics(question, language) {
    const q = question.toLowerCase().replace(/[০-৯]/g, n => String(n.charCodeAt(0)-2534))
    const t = labels[/\bkoto\b|\bkotojon\b|\bkoyjon\b/.test(q) ? 'bn' : language] ?? labels.en
    if (/\bmimic(?:-?iv|\s+iv|\s+demo|\s+data|\s+patient)|^mimic\b/.test(q)) {
        if (/subject_id|hadm_id|\bid\b|individual|patient details|ব্যক্তি/.test(q)) return [t.demoHelp]
        return [t.scope, ...demoRows(t), t.note]
    }
    if (!/\bwho\b|বিশ্ব স্বাস্থ্য সংস্থা|\bgho\b/.test(q) || !/bangladesh|\bbgd\b|বাংলাদেশ/.test(q)) return null
    const item = series.find(s => s.code === indicator(q))
    const years = q.match(/\b(?:19|20)\d{2}\b/g) ?? []
    if (!item || years.length > 1) return [t.missing]
    const year = Number(years[0] ?? item.rows[0][0])
    const matches = item.rows.filter(row => row[0] === year)
    if (!matches.length) return [t.missing]
    return ['WHO GHO · Bangladesh · ' + year + ' · ' + item.code, item.name + ' · ' + (item.unit ?? t.unknown),
        ...matches.map(row => describe(row,t)), t.note]
}
