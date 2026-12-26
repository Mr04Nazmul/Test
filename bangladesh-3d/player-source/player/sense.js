// What may be said now. A word about the sun is not said at night, nor one about
// the heat in the rain; and nobody talks where people are at prayer.
const SUN=/রোদ|গরমটা|আবহাওয়াটা সুন্দর|দিনটা সুন্দর/,RAIN=/বৃষ্টি হইব নাকি|আকাশের ভাব/
import {answerTo} from './moods.js'
export const now={t:600,dark:false,rain:false}
export const fits=line=>!(SUN.test(line)&&(now.dark||now.rain)||RAIN.test(line)&&now.rain)
// What he answers when somebody speaks to him, or nothing if there is no answer to it.
export const reply=line=>answerTo(line)||(/আসসালাম/.test(line)?'ওয়ালাইকুম আসসালাম!':/কেমন আছ|ভালো আছ|ভালো\?/.test(line)?'ভালো আছি ভাই, আপনি কেমন আছেন?':/কাম-কাইজ|চলছে তো|শরীরটা/.test(line)?'এইতো ভাই, চলতেছে।':null)
