// 로그인 전(예시 모드)에 보여 줄 가계부 예시
// 로그인하면 내 계정 가계부(처음엔 비어 있음)로 바뀌어요.
import { LEDGER, type Ledger } from './data';

export const demoLedger = (): Ledger[] => [...LEDGER];
