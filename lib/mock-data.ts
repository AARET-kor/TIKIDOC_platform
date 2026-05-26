import type { BeautyReport, Clinic, MessageTemplate } from "./types";

export const clinics: Clinic[] = [
  {
    slug: "gangnam-lively",
    name: "Gangnam Lively Clinic",
    area: "Gangnam",
    languages: ["English", "Korean", "Japanese", "Chinese"],
    categories: ["Botox", "Filler", "Skin Booster"],
    priceRange: "Consultation-based",
    contactChannel: "LINE / WhatsApp / KakaoTalk",
    notes: "Foreigner-friendly consultation workflow with photo-based pre-consultation review."
  },
  {
    slug: "seoul-clean-beauty",
    name: "Seoul Clean Beauty",
    area: "Sinsa",
    languages: ["English", "Korean"],
    categories: ["Skin Booster", "Laser", "Acne Care"],
    priceRange: "Clinic review required",
    contactChannel: "WhatsApp",
    notes: "Good fit for visitors who want a cautious, preparation-first consultation."
  },
  {
    slug: "apgujeong-softline",
    name: "Apgujeong Softline",
    area: "Apgujeong",
    languages: ["English", "Korean", "Chinese"],
    categories: ["Filler", "Lifting", "Contour"],
    priceRange: "Range shared after staff review",
    contactChannel: "KakaoTalk / WeChat",
    notes: "Staff can review report context before confirming consultation availability."
  }
];

export const report: BeautyReport = {
  id: "demo-report",
  userName: "Guest user",
  language: "English",
  concerns: ["Facial balance", "Skin texture", "Under-eye tiredness"],
  preferences: {
    style: "Natural, not dramatic",
    budget: "Moderate",
    downtime: "Low",
    visitDate: "Flexible this month",
    area: "Gangnam or Sinsa"
  },
  summary:
    "This report organizes the user's visible concerns and consultation preferences. It does not diagnose, recommend a final treatment, or guarantee suitability.",
  discussionTopics: [
    "Ask whether the visible concern is appropriate for in-person aesthetic consultation.",
    "Discuss downtime, budget, and expected recovery carefully.",
    "Review allergies, medications, previous procedures, and pregnancy status before any final plan."
  ],
  staffSummary:
    "환자는 자연스러운 변화를 선호하며, 얼굴 균형과 피부결, 눈 밑 피곤해 보임에 대해 상담을 원합니다. 다운타임은 낮게 희망하고 강남/신사 방문을 선호합니다. 최종 적합성은 의료진 상담이 필요합니다.",
  status: "completed"
};

export const templates: MessageTemplate[] = [
  {
    category: "Initial reply",
    language: "English",
    text: "Hello {{patient_name}}, thank you for contacting {{clinic_name}}. We reviewed your consultation-prep report. A staff member can help confirm consultation availability and next steps."
  },
  {
    category: "Ask for photos",
    language: "English",
    text: "Could you please share clear front and side photos if you are comfortable? Photos are used only to prepare for consultation and do not replace clinician review."
  },
  {
    category: "Booking confirmation",
    language: "Korean",
    text: "{{patient_name}}님 예약 요청이 확인되었습니다. 방문 가능 일정과 상담 절차를 병원 직원이 검토한 뒤 안내드리겠습니다."
  },
  {
    category: "Price range explanation",
    language: "English",
    text: "Price ranges may vary depending on clinician consultation, product choice, and final suitability. We can share a cautious range first, but final details require clinic review."
  }
];
