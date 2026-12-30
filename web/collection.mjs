// 同场可以有多张票，不同场可以有同一票号。去重键必须是本地链上的场次合约地址。
// 输入由调用方先按当前账户筛选，核销后持有人不会再变化。
export function collection(tickets) {
  const stubs = tickets.filter((t) => t.used > 0);
  const count = new Set(stubs.map((t) => t.show.address.toLowerCase())).size;
  return { count, stubs, fresh: tickets.filter((t) => !t.used) };
}
