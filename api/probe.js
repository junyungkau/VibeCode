// api/probe.js — 임시 진단용 (확인 후 삭제)
export const config = { maxDuration: 60 };
export default async function handler(req, res) {
  if (req.query.t !== 'oc-probe-1212') return res.status(404).end();
  const apiKey = process.env.NVIDIA_API_KEY;
  const systemPrompt = `너는 한국 대학생의 이메일을 다듬어주는 전문가다.
학생이 막 적은 말을, 교수님께 보내기에 적절한 정중하고 간결한 이메일로 변환한다.

규칙:
- 과도하게 비굴하지 않게, 담백하고 예의 바르게
- 핵심 용건이 앞에 오도록
- 학생이 쓴 사실관계를 지어내거나 과장하지 않는다 (없는 병명, 없는 사유 추가 금지)
- 인사말 - 소속/이름 소개 - 용건 - 맺음말 구조
- 소속/이름은 [학과]와 [이름] 플레이스홀더로 남긴다

반드시 아래 JSON으로만 응답 (다른 텍스트, 마크다운 금지):
{"subject": "메일 제목", "body": "메일 본문 전체"}`;
  const userPrompt = '상황: deadline
학생이 하고 싶은 말: 교수님 저 내일 과제 제출 하루만 늦게 내도 될까요 감기 걸려서요';
  const C = [
    ['nvidia/nemotron-3.5-lightning-30b-a3b', { chat_template_kwargs: { enable_thinking: false } }],
    ['nvidia/nemotron-3.5-lightning-30b-a3b', {}],
    ['minimaxai/minimax-m3.1-flash', {}],
    ['thinkingmachines/inkling-2-small', {}],
  ];
  const one = async ([model, extra]) => {
    const t = Date.now();
    try {
      const r = await fetch('https://integrate.api.nvidia.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
        body: JSON.stringify({ model, messages: [{ role: 'system', content: systemPrompt }, { role: 'user', content: userPrompt }], temperature: 0.6, max_tokens: 1500, stream: false, ...extra }),
        signal: AbortSignal.timeout(28000)
      });
      const j = await r.json();
      return { model, think: !extra.chat_template_kwargs, ms: Date.now() - t, out: (j?.choices?.[0]?.message?.content || JSON.stringify(j)).replace(/\s+/g, ' ').slice(0, 420) };
    } catch (e) { return { model, ms: Date.now() - t, out: 'ERR ' + e.message }; }
  };
  const results = await Promise.all([...C, ...C].map(one));
  return res.status(200).json(results);
}
