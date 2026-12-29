import {getScenario,summarize,filterItems,validate,rub} from './model.js';
const $=id=>document.getElementById(id);
function make(tag,cls,text){const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el}
const text=(id,value)=>{$(id).textContent=value};
let data, stats, selectedFilter='all';
function renderState(key){
  const scenario=getScenario(key,data);
  text('state-title',scenario.title);text('state-badge',scenario.badge);$('state-badge').className='badge '+scenario.tone;
  text('state-description',scenario.description);text('action-title',scenario.action);text('action-text',scenario.next);
  const payment=scenario.payment==='paid';text('payment-badge',payment?'Оплачен (демо)':'Не оплачен');$('payment-badge').className='badge payment '+(payment?'paid':'unpaid');
  text('total-note',scenario.snapshotNote);
  $('steps').replaceChildren(...scenario.steps.map((stage,index)=>{
    const step=make('div','step '+stage.state);if(stage.state==='current')step.setAttribute('aria-current','step');
    const status=stage.state==='done'?'Пройден':stage.state==='current'?'Сейчас':'Далее';
    const node=make('span','node',stage.state==='done'?'✓':String(index+1));node.setAttribute('aria-hidden','true');
    step.append(node,make('span','step-title',stage.label),make('span','step-status',status));return step;
  }));
}
function cell(label,value,cls){const td=make('td',cls,value);if(label)td.dataset.label=label;return td}
function row(item){
  const pending=item.status==='pending';const tr=make('tr',pending?'pending-row':'');tr.append(cell('',String(item.id)));
  const product=cell('');product.append(make('div','client',item.clientName));
  const supplier=make('div','supplier');
  supplier.append(make('span','arrow','↳'),document.createTextNode(pending?'Ожидаем предложение поставщика':item.supplierName));
  product.append(supplier);if(item.supplierSku)product.append(make('span','sku','Артикул: '+item.supplierSku));
  tr.append(product,cell('Количество',item.quantity+' '+item.unit,'qty'),
    cell('Цена за единицу',pending?'Уточняется':rub(item.unitPriceKopecks),pending?'unknown':'money'),
    cell('Сумма позиции',pending?'Не включена':rub(item.lineTotalKopecks),pending?'unknown':'money amount'),
    cell('Отгрузка',pending?'Уточняется':item.shippingEta||'Срок уточняется',pending?'unknown':'eta'));
  const status=cell('');status.append(make('span','row-tag'+(pending?' pending':''),pending?'В подборе':'Подобрана'));tr.append(status);return tr;
}
function renderItems(){
  const visible=filterItems(data.items,selectedFilter);$('lines').replaceChildren(...visible.map(row));
  text('filter-info',`Показано ${visible.length} из ${stats.total}. Итог по всей заявке.`);
  document.querySelectorAll('.filter').forEach(button=>{const active=button.dataset.filter===selectedFilter;button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));});
}
function render(){
  text('order-number','№'+data.number);document.title='Заявка '+data.number+' · Кабинет покупателя';
  text('total',rub(stats.totalKopecks));text('table-total',rub(stats.totalKopecks));
  text('matched-count',stats.matched+' из '+stats.total);text('progress-value',Math.round(stats.matched/stats.total*100)+'%');
  $('progress').style.width=(stats.matched/stats.total*100)+'%';
  $('progress').parentElement.setAttribute('aria-valuemax',String(stats.total));
  $('progress').parentElement.setAttribute('aria-valuenow',String(stats.matched));
  text('item-count',String(stats.total));text('invoice-number',data.invoice.number);
  // Attached PDF has a stable relative URL; do not use source's root-absolute /materials URL.
  $('payer-info').replaceChildren(...[['Наименование',data.payer.name],['ИНН',data.payer.inn],['КПП',data.payer.kpp],['Адрес',data.payer.address],['Эл. почта',data.payer.email]].flatMap(([k,v])=>[make('dt','',k),make('dd','',v)]));
  const counts={all:stats.total,matched:stats.matched,pending:stats.pending};document.querySelectorAll('.filter').forEach(button=>{button.querySelector('span').textContent=String(counts[button.dataset.filter]);button.addEventListener('click',()=>{selectedFilter=button.dataset.filter;renderItems()})});
  $('scenario').addEventListener('change',()=>renderState($('scenario').value));renderState($('scenario').value);renderItems();
}
try{
  const response=await fetch('./order.json');if(!response.ok)throw new Error('Не удалось загрузить данные');
  data=await response.json();stats=validate(data);render();
}catch(error){console.error(error);$('error').hidden=false;$('content').hidden=true}
finally{$('content').setAttribute('aria-busy','false')}
