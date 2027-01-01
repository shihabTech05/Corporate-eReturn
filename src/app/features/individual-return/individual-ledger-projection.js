// Canonical Individual eReturn / ledger recognized-credit projection.
// The Rev10 inline copy is generated from this module; tests require exact equality.
export function projectIndividualLedgerRows(state, assessmentYear) {
  const regularState={...state,assessment:state?.assessment||{},entries:state?.entries||{},payment:state?.payment||{}};
  const store={year:assessmentYear};
  const regularIncomeNames={employment:'Income from Employment',rent:'Income from Rent',agriculture:'Income from Agriculture',business:'Income from Business or Profession',capitalGain:'Capital Gains',financialAssets:'Income from Financial Assets',otherSources:'Income from Other Sources',firm:'Partner of a Firm',aop:'Member of an AoP',spouseMinor:'Spouse / Minor Children Income',foreign:'Foreign Income',exempt:'Tax Exempted Income',voluntary:'Voluntary Disclosure'};
  const extKinds={importSource:{label:'Import source tax',bucket:'source'},vehicleSource:{label:'Commercial vehicle source tax',bucket:'source'},otherSource:{label:'Other source tax',bucket:'source'},aitCar:{label:'AIT on car',bucket:'ait'},ait154:{label:'AIT under section 154',bucket:'ait'},aitImport:{label:'AIT on import',bucket:'ait'},returnPayment:{label:'Tax paid with return [Section 173]',bucket:'return'},refund:{label:'Refund adjustment',bucket:'refund'},carry:{label:'Carry-forward adjustment',bucket:'carry'},environment:{label:'Environmental surcharge payment',bucket:'unverified'}};
  function rHeadKeys(){const a=regularState.assessment,taxable=a.taxable!=='No';return [...(taxable&&Array.isArray(a.heads)?a.heads:[]),...(taxable&&a.firm?['firm']:[]),...(taxable&&a.aop?['aop']:[]),...(taxable&&a.spouseMinor?['spouseMinor']:[]),...(taxable&&a.foreign&&a.resident!=='Non Resident'?['foreign']:[]),...(taxable&&a.voluntary?['voluntary']:[]),...(a.exempt==='Yes'?['exempt']:[])].filter((x,i,z)=>z.indexOf(x)===i)}
function rNum(v){let n=Number(v);return Number.isFinite(n)?n:0}
function rAgriIsU41(e){return e?.type==='Special Agricultural Income'&&e?.specialType==='Failure of deduction, collection or Payment of Source Tax [U/S 41(6)]'}
function rBizIsU56(e){return Boolean(e&&e.businessCategory==='Special Business Income'&&(e.specialBusinessType==='Failure of deduction, collection or Payment of Source Tax [U/S 56]'||e.specialBusinessType==='Source-Tax Failure u/s 56'))}
function rIsDeveloperSigning(type){return type==='Signing Money/Other benefits from the Developer'}
function rInlineClaimPurpose(cat,e){if(cat==='capitalGain'&&rIsDeveloperSigning(e.type))return 'Signing Money [ Section-115]';if(cat==='financialAssets'&&e.type==='Dividend (Any kind)')return 'Dividend [ Section-117]';if(cat==='financialAssets'&&e.type==='Interest/Profit (Bank/FI)')return 'Bank/FI Interest/Profit';if(cat==='otherSources'&&e.type==='Royalty')return 'Royalties [ Section-91]';if(cat==='otherSources'&&e.type==='Fees for Technical Services')return 'Service Payment';return ''}
function rCanClaimInline(cat,e){return !!rInlineClaimPurpose(cat,e)}
function extSafeList(x){return Array.isArray(x)?x:[]}
function extHas(v){return v!==undefined&&v!==null&&String(v).trim()!==''}
function lfSourceType(e){return String(e?.type||e?.businessCategory||e?.propertyType||'')}
function extSavedRaw(e){return extSafeList(e?.ledgerClaims).filter(c=>c&&c.saved&&extHas(c.saved.amount)&&Number.isFinite(Number(c.saved.amount))&&Number(c.saved.amount)>=0)}
function extSaved(e){return extSavedRaw(e).filter(c=>!Object.prototype.hasOwnProperty.call(c.saved,'sourceType')||c.saved.sourceType===lfSourceType(e))}
function extPaymentSaved(){return extSafeList(regularState.payment?.ledgerItems).filter(x=>x&&x.saved&&extKinds[x.kind])}
function exactExtraDuplicates(cat,e){
  let claim=e?.claim,purpose=e&&rInlineClaimPurpose(cat,e);
  if(!claim||!purpose||(claim.purpose&&claim.purpose!==purpose)||(claim.incomeType&&claim.incomeType!==e.type))return [];
  return extSaved(e).filter(c=>rSec86ProofsMatch(claim,c.saved));
}
function rBaseInlineOrDeclaredCredit(cat,e){
  if(cat==='agriculture'&&rAgriIsU41(e))return 0;
  let hasSavedExtra=extSaved(e).length>0;
  if(rCanClaimInline(cat,e)){
    if(e?.claim){
      let purpose=rInlineClaimPurpose(cat,e);
      return (!e.claim.purpose||e.claim.purpose===purpose)&&(!e.claim.incomeType||e.claim.incomeType===e.type)?rNum(e.claim.claimedAmount):0;
    }
    if(cat==='financialAssets'&&e?.type==='Interest/Profit (Bank/FI)'&&!hasSavedExtra&&extHas(e.tds))return rNum(e.tds);
    return 0;
  }
  let chosen=[e?.tds,e?.sourceTax,e?.taxDeducted].find(extHas);
  return chosen!==undefined?rNum(chosen):0;
}
function rSec86DocFamily(dt){let s=String(dt||'').trim().toLowerCase();if(!s)return '';if(s==='certificate'||s==='tds certificate')return 'certificate';if(s==='challan'||s==='tds challan')return 'challan';if(s==='ibas++')return 'ibas++';return '';}
function rSec86ProofParts(obj){if(!obj)return null;let ay=String(obj.assessmentYear||obj.ay||'').trim().toLowerCase(),dt=String(obj.documentType||obj.purpose||'').trim().toLowerCase().replace(/\s+/g,' '),au=String(obj.authority||obj.depositingAuthority||'').trim().toLowerCase().replace(/\s+/g,' '),rf=String(obj.reference||obj.challanNo||obj.certificateNo||'').trim().toLowerCase().replace(/\s+/g,''),da=String(obj.date||obj.paymentDate||'').trim().toLowerCase();if(!rf&&!au&&!da)return null;return {ay,dt,au,rf,da};}
function rSec86ProofsMatch(a,b){let pa=rSec86ProofParts(a),pb=rSec86ProofParts(b);if(!pa||!pb)return false;if(pa.ay&&pb.ay&&pa.ay!==pb.ay)return false;let fa=rSec86DocFamily(pa.dt),fb=rSec86DocFamily(pb.dt);if(fa&&fb&&fa!==fb)return false;if(!fa&&!fb&&pa.dt&&pb.dt&&pa.dt!==pb.dt)return false;if(pa.rf&&pb.rf){if(pa.rf!==pb.rf)return false;if(pa.au&&pb.au&&pa.au!==pb.au)return false;if(pa.da&&pb.da&&pa.da!==pb.da)return false;return true;}if(!pa.rf&&!pb.rf)return Boolean((pa.au||pa.da)&&pa.au===pb.au&&pa.da===pb.da);return false;}
function rSec86SeenHas(list,obj){return Array.isArray(list)&&list.some(x=>rSec86ProofsMatch(x,obj));}
function rSec86ParentAvail(entry,draftObj){if(entry&&extHas(entry.ledgerAvailable))return Math.max(0,rNum(entry.ledgerAvailable));if(draftObj&&extHas(draftObj.ledgerAvailable))return Math.max(0,rNum(draftObj.ledgerAvailable));return null;}
function rSec86Cap(amt,obj,entry){let c=[rNum(amt)];if(obj&&extHas(obj.documentAmount))c.push(Math.max(0,rNum(obj.documentAmount)));let pa=rSec86ParentAvail(entry,obj);if(pa!==null)c.push(pa);return Math.max(0,Math.min(...c));}

  let rows=[],_seenLedgerProofs=[];
  rHeadKeys().forEach(cat=>(regularState.entries[cat]||[]).forEach((e,i)=>{
    if(!e||rAgriIsU41(e)||rBizIsU56(e))return;
    let extra=extSaved(e),claim=e.claim,purpose=rInlineClaimPurpose(cat,e);
    let matching=claim&&(!claim.purpose||claim.purpose===purpose)&&(!claim.incomeType||claim.incomeType===e.type);
    let baseCredit=rBaseInlineOrDeclaredCredit(cat,e);
    let declaredRaw=[e.tds,e.sourceTax,e.taxDeducted].find(extHas);
    let hasBase=declaredRaw!==undefined;
    let pAvail=rSec86ParentAvail(e,null),pUsed=0;
    if(claim||hasBase){
      let included=extra.length&&!claim?0:baseCredit;
      let status=claim?(matching?'Saved claim':'Claim belongs to earlier type'):(extra.length?'Replaced by detailed claims':(cat==='financialAssets'&&e.type==='Interest/Profit (Bank/FI)'&&hasBase)?'Declared in draft':purpose?'Declared · claim not saved':'Declared in draft');
      if(claim&&matching){
        if(rSec86SeenHas(_seenLedgerProofs,claim)){included=0;status='Duplicate document · not included';}
        else{_seenLedgerProofs.push(claim);included=rSec86Cap(included,claim,e);if(pAvail!==null){included=Math.min(included,Math.max(0,pAvail-pUsed));pUsed+=included;}}
      }
      let declared=declaredRaw!==undefined?declaredRaw:(claim?.claimedAmount??null);
      rows.push({category:regularIncomeNames[cat]||cat,item:e.type||e.businessCategory||e.propertyType||'Income declaration',reference:claim?.reference||e.ledgerReference||'—',date:claim?.date||e.ledgerDate||'—',declared,included,status,cat,index:i,kind:'base'});
    }
    let dups=new Set(exactExtraDuplicates(cat,e));
    extra.forEach(c=>{
      let isDup=dups.has(c)||rSec86SeenHas(_seenLedgerProofs,c.saved);
      let inc=0;
      if(!isDup){
        _seenLedgerProofs.push(c.saved);
        inc=rSec86Cap(c.saved.amount,c.saved,e);
        if(pAvail!==null){inc=Math.min(inc,Math.max(0,pAvail-pUsed));pUsed+=inc;}
      }
      rows.push({category:regularIncomeNames[cat]||cat,item:(e.type||'Income')+' · source-tax document',reference:c.saved.reference||'—',date:c.saved.date||'—',declared:c.saved.amount,included:isDup?0:inc,status:isDup?'Duplicate document · not included':'Saved',cat,index:i,kind:'extra',claimRef:c.saved});
    });
    extSafeList(e.ledgerClaims).forEach(c=>{
      if(!c?.saved||!Object.prototype.hasOwnProperty.call(c.saved,'sourceType')||c.saved.sourceType===lfSourceType(e))return;
      rows.push({category:regularIncomeNames[cat]||cat,item:'Saved claim · earlier source type',reference:c.saved.reference||'—',date:c.saved.date||'—',declared:c.saved.amount??null,included:0,status:'Review source type',cat,index:i,kind:'stale',claimRef:c.saved});
    });
  }));
  let p=regularState.payment||{},savedPay=extPaymentSaved();
  let manualMap=[['advanceTax','Advance income tax','ait'],['taxPaidWithReturn','Tax paid with return','return'],['refundAdjustment','Refund adjustment','refund'],['carryForward','Carry-forward adjustment','carry']];
  manualMap.forEach(([k,label,bucket])=>{
    if(!extHas(p[k]))return;
    let replaced=savedPay.some(x=>extKinds[x.kind]?.bucket===bucket);
    rows.push({category:'Tax & payment',item:label,reference:'—',date:'—',declared:p[k],included:replaced?0:rNum(p[k]),status:replaced?'Replaced by detailed records':'Entered in draft',cat:'payment',kind:'manual-payment',bucket});
  });
  if(extHas(p.environmentalSurcharge)){
    rows.push({category:'Tax & payment',item:'Environmental surcharge assessed',reference:'—',date:'—',declared:p.environmentalSurcharge,included:null,status:'Liability · not a payment',cat:'payment',kind:'liability'});
  }
  let _seenLedgerPayProofs=[];
  savedPay.forEach(x=>{
    let k=extKinds[x.kind];
    let ref=x.kind==='refund'?(x.saved.returnRef||x.saved.reference||'—'):(x.saved.reference||'—');
    let dt=x.kind==='refund'?(x.saved.filingDate||x.saved.date||'—'):(x.saved.date||'—');
    let inc=k.bucket==='unverified'?null:rNum(x.saved.amount);
    let status=k.bucket==='unverified'?'Treatment unverified':'Saved';
    if(k.bucket==='source'){
      let proof={...x.saved,assessmentYear:x.saved?.assessmentYear||store.year};
      if(rSec86SeenHas(_seenLedgerProofs,proof)){inc=0;status='Duplicate document · not included';}
      else{_seenLedgerProofs.push(proof);inc=rSec86Cap(x.saved.amount,x.saved,null);}
    }else if(k.bucket!=='unverified'){
      let proof={...x.saved,kind:x.kind,reference:ref,date:dt,assessmentYear:x.saved?.assessmentYear||store.year};
      let bucketList=_seenLedgerPayProofs.filter(z=>z.kind===x.kind);
      if(rSec86SeenHas(bucketList,proof)){inc=0;status='Duplicate document · not included';}
      else{_seenLedgerPayProofs.push(proof);}
    }
    rows.push({category:'Tax & payment',item:k.label,reference:ref,date:dt,declared:x.saved.amount,included:inc,status,cat:'payment',kind:'payment-item',bucket:k.bucket,payRef:x.saved});
  });
  return rows;

}
