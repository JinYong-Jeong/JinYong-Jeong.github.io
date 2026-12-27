export const site = {
  name: "Jinyong Jeong",
  shortName: "JJ",
  title: "Jinyong Jeong | Interactive CV",
  description:
    "LLM과 AI 에이전트를 연구하는 가천대학교 학부연구생 정진용의 공부 노트, 프로젝트, 논문과 활동 기록",
  url: "https://jinyong-jeong.github.io",
  locale: "ko_KR",
  author: {
    name: "Jinyong Jeong",
    displayName: "Jinyong",
    role: "Undergraduate Researcher",
    location: "Seoul, Korea",
    avatar: "https://avatars.githubusercontent.com/u/174023460?v=4",
    bio: "LLM과 AI 에이전트를 연구하는 가천대학교 학부연구생",
    longBio:
      "언어 모델이 도구를 활용해 답을 찾는 과정을 구현한 연구·개발 기록"
  },
  nav: [
    { label: "CV", href: "/" },
    { label: "Projects", href: "/projects/" },
    { label: "Writing", href: "/blog/" },
    { label: "Chat", href: "/chat/" }
  ],
  categories: {
    llm: {
      label: "LLM",
      description: "언어 모델의 구조와 파인튜닝, 추론, 평가에 관한 기록"
    },
    "federated-learning": {
      label: "Federated Learning",
      description: "클라이언트 선정과 데이터 분포 차이를 다룬 Flower 기반 연합학습 실험 기록"
    },
    "paper-review": {
      label: "Paper Review",
      description: "논문의 핵심 아이디어와 구현 방법을 정리한 글"
    },
    "experiment-log": {
      label: "Experiment Log",
      description: "실험 조건과 결과, 실패 원인과 다음 실험 계획"
    },
    development: {
      label: "Development",
      description: "개발 환경과 도구, 작업 자동화와 블로그 운영 기록"
    }
  },
  techStack: [
    "Python",
    "PyTorch",
    "Hugging Face",
    "Flower",
    "Docker",
    "Linux",
    "Git",
    "VS Code"
  ],
  focusAreas: [
    "연합학습 기반 LLM 파인튜닝",
    "LLM 평가 자동화",
    "PEFT/LoRA 실험 재현",
    "실험 로그와 결과 시각화"
  ],
  socials: [
    { label: "GitHub", href: "https://github.com/JinYong-Jeong", icon: "github" },
    { label: "Email", href: "mailto:wjdwlsdyd5373@gmail.com", icon: "mail" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/jinyongjeong", icon: "linkedin" }
  ],
  achievements: [
    {
      title: "학부연구생",
      organization: "가천대학교 Cognitive Computing Lab",
      period: "2025.10 — Present",
      note: "개인 건강 데이터를 보호하는 연합학습과 AI 에이전트 연구"
    },
    {
      title: "연합학습 기반 개인건강데이터 프라이버시 보호형 AI-Agent 시스템 연구",
      organization: "한국빅데이터학회 · KCI",
      period: "제1저자",
      note: "정진용, 송인서, 이강윤"
    }
  ]
} as const;

export type CategoryKey = keyof typeof site.categories;
