import { cv, type CvEducation } from "./cv.ts";
import { site } from "./site.ts";

export interface PersonaSource {
  label: string;
  href: string;
  detail: string;
}

export interface PersonaRecord {
  id: string;
  title: string;
  aliases: readonly string[];
  summary: string;
  details: readonly string[];
  role?: string;
  period?: string;
  gpa?: CvEducation["gpa"];
  publication?: { year: string; status: string; explanation: string };
  project?: boolean;
  projectDate?: { day: string; updated: boolean };
  sources: PersonaSource[];
}

const cvSource = (
  label: string,
  anchor: string,
  detail: string,
): PersonaSource => ({
  label,
  href: `/#${anchor}`,
  detail,
});

const { gpa } = cv.education;
const latestTerm = gpa.terms.at(-1)!;

/** Only public profile facts. No inferred personality, dates, responsibilities or opinions. */
export const personaRecords: PersonaRecord[] = [
  {
    id: "interview-fit",
    title: "팀에 기여할 수 있는 부분",
    aliases: [],
    summary:
      "AI 에이전트가 연구용 모델을 도구로 활용할 수 있게 만들어요. 제1저자로 참여한 개인 건강 데이터 연구에서는 건강 예측 모델 다섯 개를 에이전트에 연결하고, 사용자의 상황에 맞게 예측 결과를 설명하도록 했어요.",
    details: [
      "FedOps 1.3에서는 다른 개발자도 모델을 공유하고 에이전트에 연결할 수 있도록 팀원들과 플랫폼을 개발했어요.",
    ],
    sources: [
      cvSource(
        "개인 건강 데이터와 AI 에이전트 연구",
        "health-agent",
        "제1저자 · 건강 예측 모델 다섯 가지",
      ),
      cvSource(
        "FedOps 1.3",
        "fedops",
        "모델 공유와 에이전트 도구 연결 · 팀 프로젝트",
      ),
    ],
  },
  {
    id: "interview-strength",
    title: "연구와 프로젝트에서 드러난 강점",
    aliases: [],
    summary:
      "아이디어를 코드로 옮기고 실제 기기에서 검증하는 게 제 강점이에요. System 1 연구에서는 생성 모델을 고정한 채 작은 판단 모델만 학습하는 방법을 실험했어요. Galaxy S24 Ultra에서도 판단 모델을 학습할 수 있다는 걸 확인했어요.",
    details: [
      "배운 내용을 다른 사람도 따라 해 볼 수 있게 풀어 쓰는 편이에요. A.ing 동료들과 만든 ResNet 교재에는 잔차 연결을 PyTorch로 구현하고 CIFAR-10 이미지 분류 결과를 비교하는 실습을 담았어요.",
    ],
    sources: [
      cvSource(
        "System 1 온디바이스 연구",
        "system-1",
        "제1저자 · Galaxy S24 Ultra 검증",
      ),
      cvSource(
        "A.ing ResNet 실습 교재",
        "aing",
        "논문 가이드와 PyTorch 실습 공동 제작",
      ),
    ],
  },
  {
    id: "interview-weakness",
    title: "제가 생각하는 단점",
    aliases: [],
    summary:
      "제가 스스로 꼽은 단점은 공개 CV에 적어 두지 않았어요. 함께 일할 때 어떤 점을 보완하려고 하는지 궁금하시다면 제게 직접 물어봐 주세요.",
    details: [],
    sources: [
      {
        label: "정진용에게 메일 쓰기",
        href: `mailto:${cv.email}`,
        detail: "직접 대화하기",
      },
    ],
  },
  {
    id: "profile",
    title: "정진용 소개",
    aliases: [
      "정진용",
      "진용",
      "자기소개",
      "자기 소개",
      "소개",
      "너에 대해",
      "학생이",
      "학생인",
      "어떤 사람",
      "공부",
      "학업",
      "어떤 활동",
      "무슨 활동",
      "뭐 하고",
      "뭐하고",
      "누구",
      "jinyong",
      "who are you",
      "about you",
      "what do you do",
      "what are you working on",
      "tell me about yourself",
    ],
    summary: `저는 정진용이에요. ${cv.intro}`,
    details: [
      cv.description,
      "연구와 프로젝트에서 배운 내용을 이 사이트에 기록해요.",
    ],
    role: cv.experience[0].role,
    sources: [
      cvSource("CV · 소개와 경험", "experience", "학력 · 연구실 · A.ing"),
    ],
  },
  {
    id: "military",
    title: "군 복무",
    aliases: [],
    summary: `${cv.military.unit}에서 복무했어요. 특기는 ${cv.military.specialty}였고 ${cv.military.assignment}에서 근무했어요. (${cv.military.period})`,
    period: cv.military.period,
    details: [],
    sources: [cvSource("CV · 군 복무", "military", cv.military.period)],
  },
  {
    id: "education",
    title: "학력",
    aliases: [
      "학교",
      "학력",
      "전공",
      "졸업",
      "입학",
      "학부",
      "가천대학교",
      "education",
      "university",
      "gachon",
    ],
    summary: `가천대학교에서 컴퓨터공학을 전공하고 있어요.\n${cv.education.degree} · ${cv.education.period}`,
    details: [cv.education.note],
    period: cv.education.period,
    sources: [cvSource("CV · 학력", "education", cv.education.period)],
  },
  {
    id: "gpa",
    title: "학기별 평점",
    aliases: [],
    gpa,
    summary: `${latestTerm.year}년 ${latestTerm.semester}학기까지 학점 계산기로 집계한 전체 누적 평점은 ${gpa.cumulative.toFixed(2)}점, 전공 누적 평점은 ${gpa.major.toFixed(2)}점이에요. 둘 다 ${gpa.scale}점 만점이에요.`,
    details: gpa.terms.map(({ year, semester, value }) => `${year}년 ${semester}학기 · ${value.toFixed(2)}점`),
    sources: [cvSource("학기별 평점 그래프", "gpa", "전체·전공 누적 평점과 학기별 전체 평점")],
  },
  ...cv.experience.map(
    (item, index): PersonaRecord => ({
      id: index === 0 ? "lab" : "community",
      title: item.organization,
      aliases:
        index === 0
          ? [
              "연구실",
              "ccl",
              "cognitive computing",
              "학부연구생",
              "연구 경력",
              "lab",
            ]
          : [
              "동아리",
              "부회장",
              "a.ing",
              "aing",
              "에이잉",
              "커뮤니티",
              "스터디",
              "community",
              "society",
            ],
      summary: index === 0
        ? `가천대학교 ${item.organization}에서 ${item.role}으로 활동하고 있어요. ${item.summary}`
        : item.summary,
      details: item.details,
      role: item.role,
      period: item.period,
      sources: [
        cvSource(
          `CV · ${item.organization}`,
          index === 0 ? "ccl" : "aing-experience",
          `${item.role} · ${index === 0 ? "" : "전체 활동 "}${item.period}`,
        ),
        { label: "공개 활동 기록", href: item.href, detail: item.organization },
      ],
    }),
  ),
  {
    id: "research",
    title: "관심 연구 분야와 논문",
    aliases: [
      "연구",
      "논문",
      "publication",
      "research",
      "관심 분야",
      "관심사",
      "연합학습",
      "federated",
      "llm",
      "에이전트",
      "agent",
      "온디바이스",
    ],
    summary: cv.description,
    details: cv.publications.map(
      (paper) =>
        `${paper.korean} — ${paper.role}, ${paper.year}, ${paper.status}.`,
    ),
    sources: [
      cvSource("CV · 연구와 논문", "research", "각 연구의 역할과 게재 상태"),
    ],
  },
  ...cv.publications.map(
    (paper): PersonaRecord => ({
      id: paper.id,
      title: paper.korean,
      aliases: [
        paper.id,
        paper.title,
        paper.korean,
        ...({
          "system-1": [
            "system 1",
            "시스템1",
            "시스템 1",
            "동결",
            "간접 튜닝",
            "s24",
            "frozen",
            "판단 모델",
          ],
          "gpu-scheduling": [
            "gpu",
            "스케줄링",
            "scheduling",
            "기관 업무",
            "메모리 이관",
          ],
          "inference-caching": ["캐싱", "캐시", "caching", "병리", "중복 추론"],
          "cumulative-token-alignment": [
            "누적 토큰",
            "토큰 학습량",
            "학습량 정합화",
            "글로벌 에폭",
            "cumulative token",
            "token-usage alignment",
          ],
          "health-agent": [
            "개인건강",
            "건강",
            "헬스",
            "웨어러블",
            "프라이버시",
            "kci",
            "health",
            "privacy",
          ],
        }[paper.id] ?? []),
      ],
      summary: paper.description,
      details: [
        `참여 역할 · ${paper.role}`,
        `${paper.venue} · ${paper.year} · ${paper.status}`,
        ...(paper.award ? [`이 연구로 ${paper.award}을 받았어요.`] : []),
      ],
      role: paper.role,
      publication: {
        year: String(paper.year),
        status: paper.status,
        explanation: ({
          "system-1": "큰 언어 모델의 가중치는 고정하고 글의 방향을 정하는 작은 판단 모델만 학습했어요. Galaxy S24 Ultra에서도 이 판단 모델을 학습할 수 있다는 걸 확인했어요.",
          "gpu-scheduling": "학습 중에 기관 업무가 들어오면 GPU를 먼저 쓰게 하고, 그 업무가 끝나면 멈췄던 학습을 이어가는 방법을 연구했어요.",
          "inference-caching": "병리 이미지 분석에 쓰는 여러 모델 중 일부만 바뀌면 모델 버전과 입력 이미지가 그대로인 부분은 이전 분석 결과를 다시 쓰도록 했어요.",
          "cumulative-token-alignment": "여러 기기가 함께 언어 모델을 학습할 때 통신 횟수가 달라도 학습에 쓰는 전체 토큰 수는 같게 맞춰서 결과를 비교했어요.",
          "health-agent": "웨어러블에서 모은 건강 데이터를 각 기기에 두고, AI 에이전트가 다섯 가지 건강 예측 모델을 사용해 결과를 설명하도록 했어요.",
        } as Record<string, string>)[paper.id] ?? paper.description,
      },
      sources: [
        cvSource(
          paper.korean,
          paper.id,
          `${paper.role} · ${paper.status}`,
        ),
        { label: paper.linkLabel, href: paper.href, detail: paper.venue },
      ],
    }),
  ),
  ...cv.work.map(
    (work): PersonaRecord => ({
      id: work.id === "aing" ? "aing-resnet" : work.id,
      project: true,
      title: work.title,
      aliases: [
        work.id,
        work.title,
        work.subtitle,
        ...({
          fedops: ["fedops", "페드옵스", "registry", "agent studio", "플랫폼"],
          aing: [
            "ResNet",
            "잔차 연결",
            "주니어 스터디",
            "교육자료",
            "교육 자료",
            "실습 교재",
            "CIFAR-10",
            "residual network",
          ],
          portfolio: [
            "이 사이트",
            "이 웹사이트",
            "포트폴리오",
            "개인 사이트",
            "디자인",
            "astro",
            "웹사이트",
            "portfolio",
            "design system",
          ],
        }[work.id] ?? []),
      ],
      summary:
        work.id === "portfolio"
          ? "공부 노트의 책장을 넘기며 제 연구와 프로젝트를 살펴볼 수 있어요. 사이트 안내에서 AI를 켜면 1.7B 모델이 공개 자료를 요약해요. ‘진용과 대화’에서는 제 말투를 학습한 4B 모델과 일상 대화를 나눌 수 있어요."
          : work.id === "fedops"
            ? "연합학습으로 만든 모델을 AI 에이전트의 도구로 연결하는 FedOps 1.3 개발에 참여했어요."
            : "A.ing 동료들과 ResNet 실습 교재를 만들었어요. PyTorch로 잔차 블록을 구현하고 CIFAR-10 이미지 분류 결과를 비교하는 실습을 담았어요.",
      details: [
        ...(work.id === "portfolio"
          ? [
              "공부 노트에서 연구나 프로젝트를 골라 제 역할을 물어보면 답변과 함께 근거 링크를 볼 수 있어요.",
              "사이트 안내는 AI를 켜기 전에도 공개 기록으로 답해요. 일상 대화에 쓰는 4B 모델은 Chrome에서 WebGPU로 실행해요.",
            ]
          : work.id === "fedops"
            ? ["팀에서 만든 모델은 Registry에 공유하고, Agent Studio에서는 그 모델을 에이전트의 도구로 연결해 서비스에 쓸 수 있어요."]
            : ["스터디에서는 빈칸이 있는 노트북에 PyTorch 코드를 채워 ResNet을 구현하고, CIFAR-10 이미지 분류 실험 결과를 비교해요."]),
        `관련 기술 · ${work.tags.join(", ")}`,
        work.subtitle,
      ],
      sources: [
        cvSource(`CV · ${work.title}`, work.id, work.categoryLabel),
        { label: work.linkLabel, href: work.href, detail: work.title },
      ],
    }),
  ),
  {
    id: "work",
    title: "개발과 프로젝트",
    aliases: [
      "프로젝트",
      "개발",
      "작업",
      "만든",
      "구현",
      "경험",
      "project",
      "work",
      "engineering",
    ],
    summary: `제가 참여한 프로젝트는 ${cv.work.map((item) => item.title).join(", ")} 등이에요. A.ing에서는 동료들과 ResNet 논문 해설과 PyTorch 실습 자료를 만들었어요.`,
    details: cv.work.map((item) => `${item.title} · ${item.description}`),
    sources: [
      cvSource("CV · 대표 프로젝트", "work", "프로젝트와 소스 링크"),
      {
        label: "프로젝트 아카이브",
        href: "/projects/",
        detail: "공개 저장소와 작업 기록",
      },
    ],
  },
  {
    id: "awards",
    title: "수상 기록",
    aliases: [
      "수상",
      "상 받",
      "우수논문",
      "장려",
      "가천인재",
      "award",
      "recognition",
      "성과",
    ],
    summary: `수상 내역 · ${[...new Set(cv.awards.map((item) => item.title))].join(", ")}`,
    details: cv.awards.map(
      (item) =>
        `${item.date === "—" ? "수상일 미기재" : item.date} · ${item.title} · ${item.organization}. ${item.detail}`,
    ),
    sources: [
      cvSource("CV · 수상 기록", "awards", "기관 · 연구 · 확인된 날짜"),
    ],
  },
  {
    id: "tools",
    title: "사용하는 도구",
    aliases: [
      "기술",
      "스택",
      "도구",
      "언어",
      "python",
      "pytorch",
      "docker",
      "flower",
      "tech",
      "stack",
      "tool",
    ],
    summary: `연구와 개발에 ${site.techStack.join(", ")} 등을 사용해요.`,
    details: [
      "예를 들어 A.ing의 ResNet 교재에서는 PyTorch로 잔차 블록을 구현하는 실습을 다뤘어요.",
    ],
    sources: [
      cvSource("CV · 대표 프로젝트", "work", "프로젝트별 기술과 활용 사례"),
      {
        label: "GitHub",
        href: "https://github.com/JinYong-Jeong",
        detail: "공개 소스 코드",
      },
    ],
  },
  {
    id: "writing",
    title: "글과 실험 기록",
    aliases: [
      "블로그",
      "글",
      "기록",
      "실험 로그",
      "읽을",
      "writing",
      "blog",
      "post",
    ],
    summary:
      "논문을 읽고 코드를 구현하면서 배운 점과 실험 결과를 Writing에 기록해요.",
    details: Object.values(site.categories).map(
      (category) => `${category.label} · ${category.description}`,
    ),
    sources: [
      {
        label: "Writing · 글 아카이브",
        href: "/blog/",
        detail: "논문 리뷰 · 구현 · 실험 기록",
      },
    ],
  },
  {
    id: "contact",
    title: "연락과 프로필",
    aliases: [
      "연락",
      "이메일",
      "메일",
      "협업",
      "문의",
      "깃허브",
      "링크드인",
      "contact",
      "email",
      "github",
      "linkedin",
      "채용",
    ],
    summary: `협업이나 연구 관련 문의는 ${cv.email}로 보내 주세요.`,
    details: [
      "GitHub에서는 코드를, LinkedIn에서는 연구와 활동 이력을 볼 수 있어요.",
    ],
    sources: [
      {
        label: "이메일 보내기",
        href: `mailto:${cv.email}`,
        detail: "정진용에게 직접 연락",
      },
      {
        label: "LinkedIn",
        href: "https://www.linkedin.com/in/jinyongjeong/",
        detail: "공개 프로필",
      },
    ],
  },
];

export const personaStarters = [
  "어떤 사람인지 소개해 줘",
  "너는 뭘 잘해?",
  "직접 만든 프로젝트가 궁금해",
];

/** Older book facet names resolve to the same public records as direct record buttons. */
export const personaTopicAliases: Record<string, string> = {
  learning: "profile",
  building: "portfolio",
  together: "community",
};

export const personaSystemPrompt =
  "상대방의 메시지에 자연스러운 한국어 채팅 말투로 답해. " +
  "편하게 반말로, 질문에 바로 답하고 한 문장 안에서 결론까지 말해. 상대가 말하지 않은 상황을 지어내지 마.";
