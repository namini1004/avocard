import { CardExplorer } from "@/components/CardExplorer";
import { discoverCards } from "@/lib/card-discovery";
import { AvocadoMascot } from "@/components/AvocadoMark";
import { Plus } from "lucide-react";

const faq = [
  [
    "피킹률은 어떻게 계산하나요?",
    "할인과 현금처럼 쓸 수 있는 적립을 더한 뒤 연회비의 12분의 1을 빼고, 전체 월 사용액으로 나눈 비율입니다. 월 50만원을 쓰고 1만6천원을 할인받았다면 연회비 1만2천원 기준으로 순혜택은 1만5천원, 피킹률은 3%입니다.",
  ],
  [
    "최대 피킹률과 내 피킹률은 왜 다른가요?",
    "최대 피킹률은 카드마다 유리한 지출을 구성한 예시입니다. 내 소비에서는 직접 입력한 금액과 가맹점, 결제 횟수 등으로 계산합니다. 연회비 부담이 할인과 적립보다 크면 순피킹률이 음수가 됩니다.",
  ],
  [
    "할인받은 결제도 실적에 포함되나요?",
    "카드마다 다릅니다. 일부는 이용액의 절반만 인정하거나 특정 업종 전체를 제외합니다. 상세에서 전월 인정액과 이번 달 결제 중 다음 달에 인정될 금액을 확인할 수 있습니다.",
  ],
  [
    "소비 내역은 어떻게 처리되나요?",
    "직접 입력한 금액과 결제 조건은 계산을 위해 서버로 보내며 별도 저장하지 않습니다. 페이지를 새로 고치면 초기화됩니다. 카드번호나 계좌 정보는 필요하지 않습니다.",
  ],
  [
    "실제 청구서와 차이가 날 수 있나요?",
    "승인 순서, 가맹점 업종, 매입 시점과 원 단위 처리에 따라 달라질 수 있습니다. 신규 발급 이벤트, 해외 결제 수수료와 카드별 미반영 항목은 제외합니다. 발급 전 카드사 상품안내를 확인하세요.",
  ],
];
export default function HomePage() {
  return (
    <>
      <CardExplorer initial={discoverCards()} campaign />
      <section id="faq" className="faq">
        <AvocadoMascot className="stamp" />
        <h2>자주 묻는 질문</h2>
        {faq.map(([q, a]) => (
          <details key={q}>
            <summary>
              {q}
              <Plus size={18} />
            </summary>
            <p>{a}</p>
          </details>
        ))}
      </section>
      <footer className="site-footer">
        <span className="wordmark">AVOCARD</span>
        <span>아는 만큼 보이는 카드</span>
        <a href="#main">맨 위로</a>
      </footer>
    </>
  );
}
