// 기록장 로직

export const CATEGORIES = ['탐구', '독서', '활동'];

export const AI_PROMPT = '다음은 내 고등학교 탐구·독서·활동 기록이다. 대입 면접 준비용으로 A4 한 장 이내로 요점만 요약하고, 예상 면접 질문 5개를 만들어줘. 기록에 없는 내용은 지어내지 마.';

export function filterRecords(records, { category = '전체', query = '' } = {}) {
  const q = query.trim().toLowerCase();
  return (records || [])
    .filter(r => category === '전체' || r.category === category)
    .filter(r => !q || `${r.title ?? ''}\n${r.content ?? ''}`.toLowerCase().includes(q))
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function buildAiPrompt(records) {
  if (!records || records.length === 0) return null;
  const lines = [...records]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map(r => {
      const subject = r.subject ? ` (${r.subject})` : '';
      return `[${r.category}] ${r.date} - ${r.title}${subject}: ${r.content}`;
    });
  return AI_PROMPT + '\n\n' + lines.join('\n');
}
