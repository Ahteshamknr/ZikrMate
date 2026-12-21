(() => {
  "use strict";
  const $=id=>document.getElementById(id),form=$("zakatForm");
  function calculate() {
    const data=new FormData(form),currency=$("currency").value,standard=$("nisab").value;
    const money=n=>new Intl.NumberFormat(undefined,{style:"currency",currency,maximumFractionDigits:2}).format(n);
    const value=k=>Number(data.get(k)||0);
    const valid=[...form.querySelectorAll('input[type="number"]')].every(i=>i.validity.valid && Number.isFinite(Number(i.value)) && Number(i.value)>=0);
    const gross=value("cash")+value("bank")+value("goldGrams")*value("goldPrice")+value("silverGrams")*value("silverPrice")+
      value("stock")+value("investments")+value("owed");
    const deductions=value("debts")+value("expenses"),net=Math.max(0,gross-deductions);
    const price=standard==="gold"?value("goldPrice"):value("silverPrice"),threshold=price*(standard==="gold"?87.48:612.36);
    const missing=(value("goldGrams")>0 && !value("goldPrice"))||(value("silverGrams")>0 && !value("silverPrice"))||!price;
    const ready=valid && !missing && [gross,deductions,net,threshold].every(Number.isFinite);
    const unpriced=(value("goldGrams")>0 && !value("goldPrice"))||(value("silverGrams")>0 && !value("silverPrice"));
    for(const [id,n] of [["gross",gross],["deductions",deductions],["net",net]])$(id).textContent=valid && !(unpriced && id!=="deductions") && Number.isFinite(n)?money(n):"—";
    $("threshold").textContent=price>0 && valid?money(threshold):"—";
    $("zakatAmount").textContent=ready?money(net>=threshold?net*.025:0):"—";
    $("zakatStatus").textContent=!valid?"Enter valid, non-negative amounts.":missing?"Enter the relevant metal prices to calculate Nisab and asset values.":
      net>=threshold?"Net wealth meets the selected Nisab.":"Net wealth is below the selected Nisab.";
    $("nisabProgress").style.width=(ready?Math.min(100,net/threshold*100):0)+"%";
  }
  form.addEventListener("input",calculate);form.addEventListener("change",calculate);
  form.addEventListener("reset",()=>requestAnimationFrame(calculate));calculate();
})();
