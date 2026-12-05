// 대학별 수시 수능 최저학력기준 (2028학년도)
// 출처: 각 대학 「2028학년도 대학입학전형 시행계획」(2026년 4월 발표).
// 시행계획 이후 모집요강(2027년 5월경)에서 바뀔 수 있으므로 화면에 반드시 확인 안내를 띄운다.
//
// rule 형식 (admission.js checkMinimum과 같음)
//   areas:  최저에 쓰는 영역 ['국어','수학','영어','탐구']
//   tamgu:  'best1' 탐구 상위 1과목 | 'avg' 2과목 평균 | 'avg-floor' 평균 소수점 버림
//           | 'both' 통합사회·통합과학을 각각 한 과목으로 셈
//   count, mode('sum' 합 | 'each' 각각), limit
//   required: 반드시 포함할 영역들, requiredAny: 이 중 하나 이상 포함
//   english: 영어 별도 기준(등급 이내), history: 한국사 기준(등급 이내)
// rule이 null이면 최저 없음. rule을 만들 수 없는 복잡한 기준은 rule 없이 text만 둔다.

export const DATA_YEAR = '2028학년도';
export const DATA_SOURCE = '각 대학 2028학년도 대입전형 시행계획(2026년 4월)';

const R = (areas, tamgu, count, mode, limit, extra = {}) => ({
  areas, tamgu, count, mode, limit,
  required: extra.req || [], requiredAny: extra.any || [],
  english: extra.eng ?? null, history: extra.hist ?? null,
});
const KSE = ['국어', '수학', '탐구'];          // 국어·수학·탐구 (영어 별도)
const KSET = ['국어', '수학', '영어', '탐구'];  // 국어·수학·영어·탐구
const HKSET = ['한국사', '국어', '수학', '영어', '탐구']; // 한국사도 영역 하나로 셈

export const UNIVS = [
  {
    name: '서울대학교', alias: ['서울대'],
    items: [
      { type: '학생부종합', name: '지역균형', lines: [{ who: '전 모집단위', text: '최저 없음', rule: null }] },
      { type: '학생부종합', name: '일반', lines: [{ who: '전 모집단위', text: '최저 없음', rule: null }] },
    ],
  },
  {
    name: '연세대학교', alias: ['연세대', '연대'],
    items: [
      { type: '학생부교과', name: '추천형', lines: [
        { who: '인문', text: '국·수·통사·통과 중 2개 합 4 (국·수 중 1개 포함), 영어 3, 한국사 4',
          rule: R(KSE, 'both', 2, 'sum', 4, { any: ['국어', '수학'], eng: 3, hist: 4 }) },
        { who: '자연', text: '국·수·통사·통과 중 2개 합 5 (수학 포함), 영어 3, 한국사 4',
          rule: R(KSE, 'both', 2, 'sum', 5, { req: ['수학'], eng: 3, hist: 4 }) },
        { who: '의예·치의예·약학', text: '1등급 2개 이상 (수학 포함), 영어 3, 한국사 4',
          rule: R(KSE, 'both', 2, 'each', 1, { req: ['수학'], eng: 3, hist: 4 }) },
        { who: '통합(상경·응용통계·생활과학·간호)', text: '인문 또는 자연(일반) 기준 중 하나 충족', rule: null, complex: true },
      ] },
      { type: '학생부종합', name: '종합인재형', lines: [
        { who: '인문', text: '국·수·통사·통과 중 2개 합 4 (국·수 중 1개 포함), 영어 3, 한국사 4',
          rule: R(KSE, 'both', 2, 'sum', 4, { any: ['국어', '수학'], eng: 3, hist: 4 }) },
        { who: '자연', text: '국·수·통사·통과 중 2개 합 5 (수학 포함), 영어 3, 한국사 4',
          rule: R(KSE, 'both', 2, 'sum', 5, { req: ['수학'], eng: 3, hist: 4 }) },
        { who: '의예·치의예·약학', text: '1등급 2개 이상 (수학 포함), 영어 3, 한국사 4',
          rule: R(KSE, 'both', 2, 'each', 1, { req: ['수학'], eng: 3, hist: 4 }) },
        { who: '국제(아시아학·HASS·ISE)', text: '국·수·통사·통과 중 2개 합 5 (국·수 중 1개 포함), 영어 2, 한국사 4',
          rule: R(KSE, 'both', 2, 'sum', 5, { any: ['국어', '수학'], eng: 2, hist: 4 }) },
        { who: '언더우드학부', text: '최저 없음', rule: null },
      ] },
      { type: '학생부종합', name: '탐구인재형', lines: [{ who: '전 모집단위', text: '최저 없음', rule: null }] },
      { type: '논술', name: '논술전형', lines: [
        { who: '약학과 제외', text: '국·수·통사·통과 중 3개 합 6 (국·수 모두 포함), 영어 3, 한국사 4',
          rule: R(KSE, 'both', 3, 'sum', 6, { req: ['국어', '수학'], eng: 3, hist: 4 }) },
        { who: '약학과', text: '국·수·통사·통과 중 3개 합 5 (국·수 모두 포함), 영어 3, 한국사 4',
          rule: R(KSE, 'both', 3, 'sum', 5, { req: ['국어', '수학'], eng: 3, hist: 4 }) },
      ] },
    ],
  },
  {
    name: '고려대학교', alias: ['고려대', '고대'],
    items: [
      { type: '학생부교과', name: '학교추천', lines: [
        { who: '인문·자연 (의학과 제외)', text: '최저 없음', rule: null },
        { who: '의학과', text: '국·수·영·탐(1) 4개 합 5, 한국사 4', rule: R(KSET, 'best1', 4, 'sum', 5, { hist: 4 }) },
      ] },
      { type: '학생부종합', name: '학업우수', lines: [
        { who: '인문·자연 (의학과 제외)', text: '국·수·영·탐(1) 4개 합 9, 한국사 4', rule: R(KSET, 'best1', 4, 'sum', 9, { hist: 4 }) },
        { who: '의학과', text: '국·수·영·탐(1) 4개 합 5, 한국사 4', rule: R(KSET, 'best1', 4, 'sum', 5, { hist: 4 }) },
      ] },
      { type: '학생부종합', name: '계열적합', lines: [{ who: '전 모집단위', text: '최저 없음', rule: null }] },
      { type: '논술', name: '논술전형', lines: [
        { who: '인문·자연', text: '국·수·영·탐(1) 4개 합 8, 한국사 4', rule: R(KSET, 'best1', 4, 'sum', 8, { hist: 4 }) },
      ] },
    ],
  },
  {
    name: '서강대학교', alias: ['서강대'],
    items: [
      { type: '학생부교과', name: '지역균형', lines: [
        { who: '전 계열', text: '국·수·영·탐(1) 중 3개 각 3등급, 한국사 4', rule: R(KSET, 'best1', 3, 'each', 3, { hist: 4 }) },
      ] },
      { type: '학생부종합', name: '일반Ⅰ', lines: [{ who: '전 계열', text: '최저 없음', rule: null }] },
      { type: '학생부종합', name: '일반Ⅱ', lines: [
        { who: '전 계열', text: '국·수·영·탐(1) 중 3개 합 7, 한국사 4', rule: R(KSET, 'best1', 3, 'sum', 7, { hist: 4 }) },
      ] },
      { type: '논술', name: '논술(일반)', lines: [
        { who: '전 계열', text: '국·수·영·탐(1) 중 3개 합 7, 한국사 4', rule: R(KSET, 'best1', 3, 'sum', 7, { hist: 4 }) },
      ] },
    ],
  },
  {
    name: '성균관대학교', alias: ['성균관대', '성대'],
    items: [
      { type: '학생부교과', name: '추천인재', lines: [
        { who: '인문과학·사회과학·경영·사범·자연과학·공학계열 등', text: '국·수·영·통사·통과 5개 중 3개 합 7',
          rule: R(KSET, 'both', 3, 'sum', 7) },
        { who: '자유전공·글로벌리더·글로벌경제·글로벌경영·전자전기·컴퓨터·반도체융합·에너지·글로벌바이오메디컬', text: '국·수·영·통사·통과 5개 중 3개 합 6',
          rule: R(KSET, 'both', 3, 'sum', 6) },
      ] },
      { type: '학생부종합', name: '융합인재', lines: [
        { who: '전 모집단위', text: '국·수·영·통사·통과 5개 중 3개 합 6', rule: R(KSET, 'both', 3, 'sum', 6) },
      ] },
      { type: '학생부종합', name: '탐구인재·성균인재·과학인재', lines: [{ who: '전 모집단위', text: '최저 없음', rule: null }] },
      { type: '논술', name: '논술(언어형·수리형)', lines: [
        { who: '인문과학·사회과학·경영·자연과학·공학계열 등', text: '국·수·영·통사·통과 5개 중 3개 합 6 (언어형으로 자연·공학계열 지원 시 수학 필수)',
          rule: R(KSET, 'both', 3, 'sum', 6) },
        { who: '자유전공·글로벌·전자전기·반도체·컴퓨터·지능형SW·약학 등', text: '국·수·영·통사·통과 5개 중 3개 합 5',
          rule: R(KSET, 'both', 3, 'sum', 5) },
        { who: '의예과', text: '국·수·영·탐(2과목 평균) 4개 합 5', rule: R(KSET, 'avg', 4, 'sum', 5) },
      ] },
    ],
  },
  {
    name: '한양대학교', alias: ['한양대'],
    items: [
      { type: '학생부교과', name: '추천형', lines: [
        { who: '자연·상경·한양인터칼리지', text: '국·수·영·탐(1) 중 3개 각 3등급 (수학 포함)',
          rule: R(KSET, 'best1', 3, 'each', 3, { req: ['수학'] }) },
        { who: '인문·의류·실내건축디자인', text: '국·수·영·탐(1) 중 3개 각 3등급', rule: R(KSET, 'best1', 3, 'each', 3) },
      ] },
      { type: '학생부종합', name: '학업형', lines: [
        { who: '자연·상경·한양인터칼리지', text: '국·수·영·통사·통과 중 3개 합 7 (수학 포함)',
          rule: R(KSET, 'both', 3, 'sum', 7, { req: ['수학'] }) },
        { who: '인문·예체능·의류·실내건축디자인', text: '국·수·영·통사·통과 중 3개 합 7', rule: R(KSET, 'both', 3, 'sum', 7) },
        { who: '의예과', text: '국·수·영·탐(2과목 평균) 중 3개 합 4', rule: R(KSET, 'avg', 3, 'sum', 4) },
      ] },
      { type: '학생부종합', name: '면접형', lines: [{ who: '전 모집단위', text: '최저 없음', rule: null }] },
      { type: '논술', name: '논술전형', lines: [
        { who: '의예과 제외', text: '국·수·영·탐(1) 중 3개 합 7', rule: R(KSET, 'best1', 3, 'sum', 7) },
        { who: '의예과', text: '국·수·영·탐(2과목 평균) 중 3개 합 4', rule: R(KSET, 'avg', 3, 'sum', 4) },
      ] },
    ],
  },
  {
    name: '중앙대학교', alias: ['중앙대', '중대'],
    note: '영어 2등급 누적 비율이 20% 미만이면 영어 1·2등급을 1등급으로 봐요. 인문·사범·사회과학·경영경제 계열은 과탐 1·2등급을 1등급으로 봐요.',
    items: [
      { type: '학생부교과', name: '지역균형 (서울캠퍼스)', lines: [
        { who: '약학부 제외', text: '국·수·영·통사·통과 중 3개 합 7, 한국사 4', rule: R(KSET, 'both', 3, 'sum', 7, { hist: 4 }) },
        { who: '약학부', text: '국·수·영·통사·통과 중 4개 합 5, 한국사 4', rule: R(KSET, 'both', 4, 'sum', 5, { hist: 4 }) },
      ] },
      { type: '학생부종합', name: 'CAU탐구형(Core)·모두의 학종(All)', lines: [{ who: '전 모집단위', text: '최저 없음', rule: null }] },
      { type: '학생부종합', name: '최저 있는 학종(Up)', lines: [
        { who: '의·약학부 제외', text: '국·수·영·통사·통과 중 3개 합 6, 한국사 4', rule: R(KSET, 'both', 3, 'sum', 6, { hist: 4 }) },
        { who: '약학부', text: '국·수·영·통사·통과 중 4개 합 5, 한국사 4', rule: R(KSET, 'both', 4, 'sum', 5, { hist: 4 }) },
        { who: '의학부', text: '국·수·영·탐(2과목 평균) 4개 합 5, 한국사 4', rule: R(KSET, 'avg', 4, 'sum', 5, { hist: 4 }) },
      ] },
      { type: '논술', name: '모두의 논술 (서울캠퍼스)', lines: [
        { who: '의·약학부 제외', text: '국·수·영·통사·통과 중 3개 합 6, 한국사 4', rule: R(KSET, 'both', 3, 'sum', 6, { hist: 4 }) },
        { who: '약학부', text: '국·수·영·통사·통과 중 4개 합 5, 한국사 4', rule: R(KSET, 'both', 4, 'sum', 5, { hist: 4 }) },
        { who: '의학부', text: '국·수·영·탐(2과목 평균) 4개 합 5, 한국사 4', rule: R(KSET, 'avg', 4, 'sum', 5, { hist: 4 }) },
      ] },
    ],
  },
  {
    name: '한국외국어대학교', alias: ['한국외대', '외대'],
    items: [
      { type: '학생부교과', name: '학교장추천', lines: [
        { who: '영어·서양어·아시아언어·중국학·일본학·사회과학·상경·경영대학, 국제학부, L&D, L&T, 자유전공(서울)', text: '국·수·영·탐(1) 중 2개 합 5', rule: R(KSET, 'best1', 2, 'sum', 5) },
        { who: '인문대학, 국가전략언어대학, 글로벌캠퍼스 모집단위', text: '국·수·영·탐(1) 중 2개 합 6', rule: R(KSET, 'best1', 2, 'sum', 6) },
      ] },
      { type: '학생부종합', name: '면접형·SW인재', lines: [{ who: '전 모집단위', text: '최저 없음', rule: null }] },
      { type: '학생부종합', name: '서류형', lines: [
        { who: '영어·서양어·아시아언어·중국학·일본학·사회과학·상경·경영·사범대학, 국제학부, L&D, L&T, 자유전공(서울)', text: '국·수·영·탐(1) 중 2개 합 6', rule: R(KSET, 'best1', 2, 'sum', 6) },
        { who: '인문대학, 국가전략언어대학, 글로벌캠퍼스 모집단위', text: '국·수·영·탐(1) 중 2개 합 7', rule: R(KSET, 'best1', 2, 'sum', 7) },
      ] },
      { type: '논술', name: '논술전형', lines: [
        { who: '영어·서양어·아시아언어·중국학·일본학·사회과학·상경·경영·AI융합대학(서울), 국제학부, L&D, L&T, 자유전공(서울)', text: '국·수·영·탐(1) 중 2개 합 5', rule: R(KSET, 'best1', 2, 'sum', 5) },
        { who: '인문대학, 글로벌캠퍼스 모집단위', text: '국·수·영·탐(1) 중 2개 합 6', rule: R(KSET, 'best1', 2, 'sum', 6) },
      ] },
    ],
  },
  {
    name: '서울시립대학교', alias: ['서울시립대', '시립대'],
    items: [
      { type: '학생부교과', name: '지역균형선발', lines: [
        { who: '전 모집단위', text: '국·수·영·탐(1) 중 3개 합 7, 한국사 4', rule: R(KSET, 'best1', 3, 'sum', 7, { hist: 4 }) },
      ] },
      { type: '학생부종합', name: '학생부종합', lines: [{ who: '전 모집단위', text: '최저 없음', rule: null }] },
      { type: '논술', name: '논술전형', lines: [
        { who: '전 모집단위', text: '국·수·영·탐(1) 중 3개 합 7, 한국사 4', rule: R(KSET, 'best1', 3, 'sum', 7, { hist: 4 }) },
      ] },
    ],
  },
  {
    name: '건국대학교', alias: ['건국대', '건대'],
    items: [
      { type: '학생부교과', name: 'KU지역균형', lines: [
        { who: '인문·자연', text: '한국사·국·수·영·탐(1) 5개 중 3개 합 8', rule: R(HKSET, 'best1', 3, 'sum', 8) },
        { who: '수의예과', text: '한국사·국·수·영·탐(2과목 평균) 5개 중 3개 합 4', rule: R(HKSET, 'avg', 3, 'sum', 4) },
      ] },
      { type: '학생부종합', name: 'KU자기추천', lines: [{ who: '전 모집단위', text: '최저 없음', rule: null }] },
      { type: '논술', name: 'KU논술우수자', lines: [
        { who: '인문·자연', text: '한국사·국·수·영·탐(1) 5개 중 3개 합 8', rule: R(HKSET, 'best1', 3, 'sum', 8) },
        { who: '수의예과', text: '한국사·국·수·영·탐(2과목 평균) 5개 중 3개 합 4', rule: R(HKSET, 'avg', 3, 'sum', 4) },
      ] },
    ],
  },
  {
    name: '동국대학교', alias: ['동국대'],
    items: [
      { type: '학생부교과', name: '학교장추천인재', lines: [{ who: '전 모집단위', text: '최저 없음', rule: null }] },
      { type: '학생부종합', name: 'Do Dream 등', lines: [{ who: '전 모집단위', text: '최저 없음', rule: null }] },
      { type: '논술', name: '논술', lines: [
        { who: '약학과 제외', text: '국·수·영·통사·통과 중 2개 합 5, 한국사 4', rule: R(KSET, 'both', 2, 'sum', 5, { hist: 4 }) },
        { who: '약학과', text: '국·수·영·통사·통과 중 3개 합 4, 한국사 4', rule: R(KSET, 'both', 3, 'sum', 4, { hist: 4 }) },
      ] },
    ],
  },
  {
    name: '숙명여자대학교', alias: ['숙명여대', '숙대'],
    items: [
      { type: '학생부교과', name: '지역균형선발', lines: [
        { who: '인문·자연 (약학부 제외)', text: '최저 없음', rule: null },
        { who: '약학부', text: '국·수·영·탐(1) 중 3개 합 5 (수학 포함)', rule: R(KSET, 'best1', 3, 'sum', 5, { req: ['수학'] }) },
      ] },
      { type: '학생부종합', name: '숙명인재(면접형)', lines: [{ who: '전 모집단위', text: '최저 없음', rule: null }] },
      { type: '논술', name: '논술우수자', lines: [
        { who: '인문·자연 (약학부 제외)', text: '국·수·영·탐(1) 중 2개 합 5', rule: R(KSET, 'best1', 2, 'sum', 5) },
        { who: '약학부', text: '국·수·영·탐(1) 중 3개 합 4 (수학 포함)', rule: R(KSET, 'best1', 3, 'sum', 4, { req: ['수학'] }) },
      ] },
    ],
  },
  {
    name: '경희대학교', alias: ['경희대'],
    items: [
      { type: '학생부교과', name: '지역균형', lines: [
        { who: '인문·자연·자율전공 (의약계열 제외)', text: '국·수·영·탐(1) 중 2개 합 5, 한국사 5', rule: R(KSET, 'best1', 2, 'sum', 5, { hist: 5 }) },
        { who: '의예·한의예·치의예·약학', text: '국·수·영·탐(1) 중 3개 합 4, 한국사 5', rule: R(KSET, 'best1', 3, 'sum', 4, { hist: 5 }) },
        { who: '예술·체육', text: '국·수·영·탐 중 1개 이상 3등급', rule: R(KSET, 'best1', 1, 'each', 3) },
      ] },
      { type: '학생부종합', name: '네오르네상스(면접형)', lines: [{ who: '전 모집단위', text: '최저 없음', rule: null }] },
      { type: '학생부종합', name: '네오르네상스(서류형)', lines: [
        { who: '인문·자연·자율전공 (의약계열 제외)', text: '국·수·영·탐(1) 중 2개 합 5, 한국사 5', rule: R(KSET, 'best1', 2, 'sum', 5, { hist: 5 }) },
        { who: '의예·한의예·치의예·약학', text: '국·수·영·탐(1) 중 3개 합 4, 한국사 5', rule: R(KSET, 'best1', 3, 'sum', 4, { hist: 5 }) },
      ] },
      { type: '논술', name: '논술우수자', lines: [
        { who: '인문·자연·자율전공 (의약계열 제외)', text: '국·수·영·탐(1) 중 2개 합 5, 한국사 5', rule: R(KSET, 'best1', 2, 'sum', 5, { hist: 5 }) },
        { who: '의예·한의예·치의예·약학', text: '국·수·영·탐(1) 중 3개 합 4, 한국사 5', rule: R(KSET, 'best1', 3, 'sum', 4, { hist: 5 }) },
        { who: '체육', text: '국·수·영·탐(1) 중 1개 이상 3등급', rule: R(KSET, 'best1', 1, 'each', 3) },
      ] },
    ],
  },
  {
    name: '이화여자대학교', alias: ['이화여대', '이대'],
    items: [
      { type: '학생부교과', name: '고교추천', lines: [
        { who: '전 모집단위', text: '국·수·영·탐(1) 중 3개 합 7', rule: R(KSET, 'best1', 3, 'sum', 7) },
      ] },
      { type: '학생부종합', name: '미래인재(서류형)', lines: [
        { who: '아래 외 모집단위', text: '국·수·영·탐(1) 중 3개 합 7', rule: R(KSET, 'best1', 3, 'sum', 7) },
        { who: '의예과', text: '국·수·영·탐(1) 4개 합 5', rule: R(KSET, 'best1', 4, 'sum', 5) },
        { who: '약학전공', text: '국·수·영·탐(1) 4개 합 6', rule: R(KSET, 'best1', 4, 'sum', 6) },
        { who: '스크랜튼학부', text: '국·수·영·탐(1) 중 3개 합 5', rule: R(KSET, 'best1', 3, 'sum', 5) },
        { who: '국제학부', text: '국·수·영·탐(1) 중 국어 포함 3개 합 7, 영어 2', rule: R(KSET, 'best1', 3, 'sum', 7, { req: ['국어'], eng: 2 }) },
      ] },
      { type: '학생부종합', name: '미래인재(면접형)', lines: [{ who: '전 모집단위', text: '최저 없음', rule: null }] },
      { type: '논술', name: '논술전형', lines: [
        { who: '아래 외 모집단위', text: '국·수·영·탐(1) 중 3개 합 7', rule: R(KSET, 'best1', 3, 'sum', 7) },
        { who: '의예과', text: '국·수·영·탐(1) 4개 합 5', rule: R(KSET, 'best1', 4, 'sum', 5) },
        { who: '약학전공', text: '국·수·영·탐(1) 4개 합 6', rule: R(KSET, 'best1', 4, 'sum', 6) },
        { who: '스크랜튼학부', text: '국·수·영·탐(1) 중 3개 합 5', rule: R(KSET, 'best1', 3, 'sum', 5) },
      ] },
    ],
  },
  {
    name: '홍익대학교', alias: ['홍익대', '홍대'], note: '서울캠퍼스 기준이에요.',
    items: [
      { type: '학생부교과', name: '학교장추천자', lines: [
        { who: '인문·자연·예술학과·캠퍼스자율전공', text: '국·수·영·탐(1) 중 2개 합 5, 한국사 4', rule: R(KSET, 'best1', 2, 'sum', 5, { hist: 4 }) },
      ] },
      { type: '학생부종합', name: '학교생활우수자(서류형)', lines: [
        { who: '인문·자연·예술학과·캠퍼스자율전공', text: '국·수·영·탐(1) 중 2개 합 5, 한국사 4', rule: R(KSET, 'best1', 2, 'sum', 5, { hist: 4 }) },
      ] },
      { type: '학생부종합', name: '학교생활우수자(면접형)', lines: [{ who: '캠퍼스자율전공', text: '최저 없음', rule: null }] },
      { type: '논술', name: '논술전형', lines: [
        { who: '인문·자연·예술학과·캠퍼스자율전공', text: '국·수·영·탐(1) 중 2개 합 5, 한국사 4', rule: R(KSET, 'best1', 2, 'sum', 5, { hist: 4 }) },
      ] },
    ],
  },
];

// 입력한 대학 이름으로 데이터 찾기. 띄어쓰기 무시, 정식 이름·줄임말 모두 받는다.
const norm = s => String(s || '').replace(/\s+/g, '').replace(/\(.*?\)/g, '');
export function findUniv(query) {
  const q = norm(query);
  if (q.length < 2) return null;
  return UNIVS.find(u => [u.name, ...u.alias].some(n => norm(n) === q))
    || UNIVS.find(u => norm(u.name).startsWith(q) && q.length >= 3)
    || null;
}
