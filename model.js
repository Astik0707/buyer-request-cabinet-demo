/** Domain data and reversible demo presentation. No persisted state changes. */
export const STAGES = [
  { key: 'received', label: 'Получена' },
  { key: 'matching', label: 'Подбор товаров' },
  { key: 'offer', label: 'Предложение' },
  { key: 'prepare', label: 'Подготовка отгрузки' },
  { key: 'shipped', label: 'Отгружена' },
];
export const SCENARIOS = {
  received: {title:'Заявка получена',badge:'Принята',tone:'neutral',description:'Сотрудники получили перечень товаров и проверяют требования к заявке. Далее начнётся подбор.',action:'Пока ничего делать не нужно',next:'Проверьте реквизиты плательщика. Мы покажем результат подбора после обработки.',payment:'unpaid',snapshotNote:'Сценарий начального этапа. Ниже сохранён состав учебной заявки на момент подбора.'},
  matching: {title:'Подбираем товары',badge:'В работе',tone:'',description:'Предложения найдены для 9 из 10 позиций. По одной позиции ещё уточняем наличие и условия.',action:'От вас пока не требуется действий',next:'Дождитесь завершения подбора. Можно изучить предварительный счёт и предложенные товары.',payment:'unpaid',snapshotNote:'Итог предварительный: товар в подборе не учтён. Сумма может измениться.'},
  offer: {title:'Предложение готово',badge:'Требуется действие',tone:'wait',description:'Подготовили частичное предложение на 9 позиций. По оставшейся позиции предложение ещё не сформировано.',action:'Проверьте частичное предложение',next:'В рабочей версии после согласования доступны оплата этих позиций и дальнейший подбор оставшейся. В демо оплата недоступна.',payment:'unpaid',snapshotNote:'Сумма относится к частичному предложению. Оставшаяся позиция может быть добавлена отдельным предложением.'},
  prepare: {title:'Готовим отгрузку',badge:'В работе',tone:'',description:'Демо: частичное предложение принято и оплачено. Комплектуем 9 согласованных позиций. Подбор оставшейся продолжается отдельно.',action:'Пока ничего делать не нужно',next:'Ожидайте уведомления об отгрузке; сроки каждой позиции указаны ниже.',payment:'paid',snapshotNote:'Сумма исходного частичного счёта. Изменение статуса оплаты условное, не является реальным платежом.'},
  shipped: {title:'Товары отгружены',badge:'Завершено частично',tone:'ok',description:'Демо: 9 согласованных позиций отгружены. Десятая позиция по-прежнему ожидает отдельного предложения.',action:'Ожидайте получение товаров',next:'В рабочей версии здесь появятся сведения об отгрузке и доставке. По неподобранной позиции продолжится обработка.',payment:'paid',snapshotNote:'Сумма относится к отгруженной части предложения. Стоимость неподобранной позиции пока неизвестна.'},
};
export function getScenario(key, order) {
  const valid = Object.hasOwn(SCENARIOS, key) ? key : 'matching';
  const base = SCENARIOS[valid];
  return { ...base,key:valid,payment:valid==='matching' ? order.paymentStatus : base.payment,
    steps:STAGES.map((stage,index)=>({...stage,state:index<STAGES.findIndex(s=>s.key===valid)?'done':stage.key===valid?'current':'future'}))
  };
}
export function summarize(order) {
  const matched = order.items.filter(item=>item.status==='matched');
  const pending = order.items.filter(item=>item.status==='pending');
  const totalKopecks = matched.reduce((sum,item)=>sum+item.quantity*item.unitPriceKopecks,0);
  return {matched:matched.length,pending:pending.length,total:order.items.length,totalKopecks};
}
export function filterItems(items,filter) {
  return filter==='matched'||filter==='pending'?items.filter(item=>item.status===filter):items;
}
export function validate(order) {
  if (!Array.isArray(order.items)||order.items.length===0) throw new Error('Empty items');
  if (new Set(order.items.map(x=>x.id)).size!==order.items.length) throw new Error('Duplicate ids');
  for(const item of order.items) {
    if (!Number.isInteger(item.quantity)||item.quantity<=0) throw new Error('Invalid quantity');
    if(item.status==='matched') {
      if(!Number.isSafeInteger(item.unitPriceKopecks)||!Number.isSafeInteger(item.lineTotalKopecks)||item.unitPriceKopecks<0||item.lineTotalKopecks!==item.quantity*item.unitPriceKopecks||!item.supplierName) throw new Error('Invalid matched item');
    } else if(item.status==='pending') {
      if(item.unitPriceKopecks!==null||item.lineTotalKopecks!==null||item.supplierName!==null) throw new Error('Invalid pending item');
    } else throw new Error('Unknown status');
  }
  const result=summarize(order);
  if(result.total!==order.totalCount||result.matched!==order.processedCount||result.totalKopecks!==order.totalKopecks) throw new Error('Totals do not match source');
  return result;
}
const money = new Intl.NumberFormat('ru-RU',{style:'currency',currency:'RUB',minimumFractionDigits:0,maximumFractionDigits:2});
export function rub(kopecks){return kopecks===null?'Не определена':money.format(kopecks/100)}
