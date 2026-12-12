"use client";
import Link from "next/link";
import { useState, useEffect } from "react";
import { Menu, Wallet, Columns2 } from "lucide-react";
import { Sheet } from "./Sheet";
import { AvocadoMascot } from "./AvocadoMark";

type Props = {
  campaign?: boolean;
  edit?: () => void;
  compare?: () => void;
  ranking?: (mode: "benefit" | "maximum" | "easy") => void;
  selected?: number;
};
export function Header({
  campaign,
  edit,
  compare,
  ranking,
  selected = 0,
}: Props) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    if (!campaign) return;
    const scroll = () => setScrolled(window.scrollY > 20);
    scroll();
    window.addEventListener("scroll", scroll, { passive: true });
    return () => window.removeEventListener("scroll", scroll);
  }, [campaign]);
  const action = (fn: () => void) => {
    setOpen(false);
    fn();
  };
  return (
    <>
      <a className="skip" href="#main">
        본문으로 건너뛰기
      </a>
      <header
        className={
          "masthead" +
          (campaign ? " overlay" : "") +
          (campaign && !scrolled ? " clear" : "")
        }
      >
        <button
          type="button"
          aria-label="메뉴 열기"
          aria-expanded={open}
          className="menu-button"
          onClick={() => setOpen(true)}
        >
          <Menu size={24} />
          <span>메뉴</span>
        </button>
        <Link className="wordmark" href="/" aria-label="아보카드 홈">
          AVOCARD
        </Link>
        <nav aria-label="주요 메뉴">
          {edit ? (
            <button
              onClick={edit}
              title="내 소비 입력"
              aria-label="내 소비 입력"
            >
              <Wallet />
              <span>내 소비</span>
            </button>
          ) : (
            <Link href="/recommend" aria-label="내 소비 입력">
              <Wallet />
              <span>내 소비</span>
            </Link>
          )}
          {compare ? (
            <button onClick={compare} title="카드 비교" aria-label="카드 비교">
              <Columns2 />
              {selected > 0 && <b>{selected}</b>}
            </button>
          ) : (
            <Link href="/compare" aria-label="카드 비교">
              <Columns2 />
            </Link>
          )}
        </nav>
      </header>
      {open && (
        <Sheet title="메뉴" side="left" onClose={() => setOpen(false)}>
          <nav className="main-links" aria-label="전체 메뉴">
            <Link href="/" onClick={() => setOpen(false)}>
              홈
            </Link>
            {ranking ? (
              <>
                <button onClick={() => action(() => ranking("benefit"))}>
                  내 소비 피킹률 순위
                </button>
                <button onClick={() => action(() => ranking("maximum"))}>
                  최대 피킹률 예시
                </button>
                <button onClick={() => action(() => ranking("easy"))}>
                  무실적 카드
                </button>
              </>
            ) : (
              <Link href="/cards">카드 랭킹</Link>
            )}
            {edit ? (
              <button onClick={() => action(edit)}>내 소비 입력</button>
            ) : (
              <Link href="/recommend">내 소비 입력</Link>
            )}
            {compare ? (
              <button onClick={() => action(compare)}>카드 비교</button>
            ) : (
              <Link href="/compare">카드 비교</Link>
            )}
            <Link href="/#faq" onClick={() => setOpen(false)}>
              자주 묻는 질문
            </Link>
          </nav>
          <AvocadoMascot className="menu-mascot" />
        </Sheet>
      )}
    </>
  );
}
