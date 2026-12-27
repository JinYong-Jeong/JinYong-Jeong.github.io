/**
 * CV content, separated from presentation.
 * Source: the owner's LinkedIn profile, publications and honors, checked 2026-11-17.
 * CCL start date comes from the existing site profile. Conference acceptance is
 * deliberately distinguished from publication; unknown award dates stay unknown.
 */
export interface CvEducation {
  school: string;
  degree: string;
  period: string;
  note: string;
  gpa: {
    scale: number;
    cumulative: number;
    major: number;
    terms: readonly { year: number; semester: 1 | 2; value: number }[];
  };
}

export interface CvExperience {
  period: string;
  organization: string;
  role: string;
  summary: string;
  details: readonly string[];
  href: string;
}

export interface CvPublication {
  id: string;
  year: string;
  type: string;
  status: string;
  role: string;
  title: string;
  korean: string;
  venue: string;
  award: string;
  description: string;
  href: string;
  linkLabel: string;
}

export interface CvAward {
  date: string;
  title: string;
  organization: string;
  detail: string;
}

export interface CvWork {
  id: string;
  category: "research" | "community" | "engineering";
  categoryLabel: string;
  title: string;
  subtitle: string;
  description: string;
  tags: readonly string[];
  href: string;
  linkLabel: string;
}

export interface CvProfile {
  name: string;
  koreanName: string;
  role: string;
  affiliation: string;
  intro: string;
  description: string;
  email: string;
  military: { period: string; unit: string; specialty: string; assignment: string };
  education: CvEducation;
  experience: readonly CvExperience[];
  publications: readonly CvPublication[];
  awards: readonly CvAward[];
  work: readonly CvWork[];
}

export const cv = {
  name: "Jinyong Jeong",
  koreanName: "정진용",
  role: "Undergraduate Researcher",
  affiliation: "Cognitive Computing Lab · Gachon University",
  intro:
    "가천대학교에서 컴퓨터공학을 전공하며 LLM과 AI 에이전트를 연구합니다. 에이전트가 도구를 사용해 답을 찾는 과정을 직접 구현하고 검증합니다.",
  description:
    "LLM이 외부 도구와 데이터를 활용하는 과정을 연구합니다. 개인건강데이터 연구에서는 예측 모델을 에이전트의 도구로 연결하고, 예측 결과를 사용자의 맥락에 맞게 설명하는 시스템을 구현했습니다.",
  email: "wjdwlsdyd5373@gmail.com",
  military: {
    period: "2023.01 — 2024.10",
    unit: "공군 제20전투비행단 정보통신대대",
    specialty: "무선통신체계정비(TACAN)",
    assignment: "BNOC",
  },
  education: {
    school: "Gachon University",
    degree: "컴퓨터공학 학사 과정",
    period: "2022.03 — 2028.02 (졸업 예정)",
    note: "가천대학교 컴퓨터공학 전공",
    // First five terms from the transcript. Fall 2026 and cumulative GPAs from the owner’s GPA calculator.
    gpa: {
      scale: 4.5,
      cumulative: 4.12,
      major: 4.13,
      terms: [
        { year: 2022, semester: 1, value: 3.72 },
        { year: 2022, semester: 2, value: 4.03 },
        { year: 2025, semester: 1, value: 4.13 },
        { year: 2025, semester: 2, value: 4.08 },
        { year: 2026, semester: 1, value: 4.28 },
        { year: 2026, semester: 2, value: 4.5 },
      ],
    },
  },
  experience: [
    {
      period: "2025.10 — Present",
      organization: "Cognitive Computing Lab",
      role: "학부연구생",
      summary: "연합학습, 개인건강데이터와 AI Agent 시스템 연구.",
      details: [
        "가천대학교 Cognitive Computing Lab에서 연합학습과 AI 에이전트 연구",
        "건강 데이터는 각 기기에 두고, 함께 학습한 예측 모델을 에이전트의 도구로 연결",
        "연합학습 모델 공유 플랫폼 FedOps 1.3 개발 참여",
      ],
      href: "https://www.linkedin.com/company/cognitive-computing-lab/",
    },
    {
      period: "2025.02 — 2027.03",
      organization: "A.ing",
      role: "인공지능 학술동아리 · 부원 → 부회장",
      summary: "가천대학교 인공지능 학술동아리 A.ing에서 부원으로 시작해 부회장을 맡았습니다.",
      details: [
        "2026년 봄, 동료들과 ResNet 주니어 스터디 교재 공동 제작. 논문 읽기부터 잔차 블록 구현과 CIFAR-10 분류 실험까지",
      ],
      href: "https://github.com/aing-gachon/26-Spring-ResNet-Study",
    },
  ],
  publications: [
    {
      id: "system-1",
      year: "2026",
      type: "Conference",
      status: "게재 확정 · 발행 예정",
      role: "제1저자 · 구두 발표",
      title: "Adapting Frozen LLMs through System 1 Fine-Tuning",
      korean: "온디바이스 환경에서 System 1 학습을 통한 동결 LLM의 간접 튜닝",
      venue: "한국데이터사이언스학회 추계종합학술대회",
      award: "우수논문상",
      description:
        "생성 모델의 가중치는 고정한 채 작은 판단 모델만 학습해 응답을 유도하는 방법. 개인화 리뷰 생성으로 성능을 평가하고 Galaxy S24 Ultra에서 판단 모델의 학습 가능성 검증",
      href: "https://www.linkedin.com/in/jinyongjeong/details/publications/",
      linkLabel: "연구 소개",
    },
    {
      id: "gpu-scheduling",
      year: "2026",
      type: "Conference",
      status: "게재 확정 · 발행 예정",
      role: "제2저자 · 포스터 발표",
      title:
        "Resource-Aware GPU Scheduling for Co-located Federated Learning and Institutional Workloads",
      korean: "연합학습과 기관 업무의 GPU 공유를 위한 자원 인식형 스케줄링",
      venue: "한국데이터사이언스학회 추계종합학술대회",
      award: "우수논문상",
      description:
        "연합학습과 기관 업무가 GPU를 공유할 때 기관 업무를 우선하는 스케줄링. 메모리가 부족하면 학습 상태를 호스트 RAM으로 옮기고 업무가 끝난 뒤 학습 재개",
      href: "https://www.linkedin.com/in/jinyongjeong/details/publications/",
      linkLabel: "연구 소개",
    },
    {
      id: "inference-caching",
      year: "2026",
      type: "Conference",
      status: "게재 확정 · 발행 예정",
      role: "제2저자 · 포스터 발표",
      title:
        "Per-Model Inference Result Caching for Efficient Re-execution of Multi-Model AI Services after Federated Learning Model Updates",
      korean:
        "연합학습 모델 갱신 후 다중 모델 AI 서비스의 재실행 효율화를 위한 모델별 추론 결과 캐싱",
      venue: "한국데이터사이언스학회 추계종합학술대회",
      award: "",
      description:
        "여러 모델로 병리 이미지를 분석할 때, 모델 버전과 입력 패치가 그대로면 이전 결과를 재사용하는 방식. 실험에서 전체 재분석과 같은 결과 확인",
      href: "https://www.linkedin.com/in/jinyongjeong/details/publications/",
      linkLabel: "연구 소개",
    },
    {
      id: "cumulative-token-alignment",
      year: "2026",
      type: "Conference",
      status: "게재",
      role: "제1저자",
      title:
        "Research on Cumulative Token-Usage Alignment for LLM Fine-Tuning in Federated Learning",
      korean:
        "연합학습 환경의 LLM 파인튜닝을 위한 누적 토큰 학습량 정합화 기반 학습 방법 연구",
      venue: "한국데이터사이언스학회 하계종합학술대회 논문집 · 273–276쪽",
      award: "장려논문상",
      description:
        "통신 횟수가 늘어도 총학습량이 일정하도록 라운드별로 표본을 나누는 방법. 의료·금융 데이터를 따로 또는 함께 학습할 때 누적 토큰 수를 맞춰 중앙집중식 파인튜닝과 비교",
      href: "https://www.koreadatascience.org/uploads/proceedings/pdfs/1781785188298-504800265.pdf#page=273",
      linkLabel: "논문 읽기",
    },
    {
      id: "health-agent",
      year: "2025",
      type: "Journal · KCI",
      status: "게재",
      role: "제1저자",
      title:
        "Research on a Privacy-Preserving AI-Agent System for Personal Health Data Based on Federated Learning",
      korean:
        "연합학습 기반 개인건강데이터 프라이버시 보호형 AI-Agent 시스템 연구",
      venue: "The Korea Journal of BigData · 10(2), 229–240",
      award: "",
      description:
        "웨어러블 원본 데이터는 각 기기에 두고, 연합학습으로 만든 건강 예측 모델 다섯 개를 로컬 AI 에이전트에 연결. 메모리와 RAG 검색, ReAct 추론을 활용해 개인 상황에 맞게 예측값을 설명하는 시스템",
      href: "https://doi.org/10.36498/kbigdt.2025.10.2.229",
      linkLabel: "논문 읽기",
    },
  ],
  awards: [
    {
      date: "2026.11",
      title: "우수논문상",
      organization: "한국데이터사이언스학회 추계종합학술대회",
      detail: "System 1 학습을 통한 동결 LLM의 간접 튜닝 · 제1저자, 구두 발표",
    },
    {
      date: "2026.11",
      title: "우수논문상",
      organization: "한국데이터사이언스학회 추계종합학술대회",
      detail:
        "연합학습과 기관 업무의 GPU 공유를 위한 자원 인식형 스케줄링 · 제2저자",
    },
    {
      date: "2026.06",
      title: "장려논문상",
      organization: "한국데이터사이언스학회 하계종합학술대회",
      detail:
        "연합학습 환경의 LLM 파인튜닝을 위한 누적 토큰 학습량 정합화 기반 학습 방법 연구 · 제1저자",
    },
    {
      date: "—",
      title: "가천인재상",
      organization: "가천대학교",
      detail: "Gachon Talent Award",
    },
  ],
  work: [
    {
      id: "fedops",
      category: "research",
      categoryLabel: "Research & engineering",
      title: "FedOps 1.3",
      subtitle: "Federated AI AgentOps",
      description:
        "연합학습 모델을 공유하고 서비스에서 활용할 수 있도록 FedOps 1.3 개발에 참여. Registry에 등록한 모델을 Agent Studio에서 에이전트의 도구로 연결하는 팀 프로젝트",
      tags: ["Federated Learning", "AI Agent", "Flower"],
      href: "https://www.linkedin.com/feed/update/urn:li:activity:7513116839154040832/",
      linkLabel: "개발 참여 기록",
    },
    {
      id: "aing",
      category: "community",
      categoryLabel: "Community",
      title: "ResNet 주니어 스터디",
      subtitle: "A.ing · 2026 Spring",
      description:
        "A.ing 동료들과 함께 만든 ResNet 실습 교재. 논문과 퀴즈로 잔차 연결을 익히고, PyTorch 코드의 빈칸을 채워 CIFAR-10 이미지 분류 결과를 비교하는 과정",
      tags: ["ResNet", "PyTorch", "CIFAR-10"],
      href: "https://github.com/aing-gachon/26-Spring-ResNet-Study",
      linkLabel: "교육자료 보기",
    },
    {
      id: "portfolio",
      category: "engineering",
      categoryLabel: "Engineering",
      title: "Personal portfolio",
      subtitle: "An interactive CV",
      description:
        "학부 공부가 연구와 개발로 이어진 과정을 다섯 장에 담은 인터랙티브 CV. 책장을 넘기며 원문을 읽고, 궁금한 점은 바로 물어볼 수 있는 공부 노트",
      tags: ["Astro", "TypeScript", "Design system"],
      href: "https://github.com/JinYong-Jeong/JinYong-Jeong.github.io",
      linkLabel: "소스코드",
    },
  ],
} as const satisfies CvProfile;
