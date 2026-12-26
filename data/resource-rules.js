// 社会資源ナビ v0.6: 制度の併用と負担額。2026-12-27 確認。
// 入力は児童の匿名条件に限定。この関数は適格性・請求額の確定を行わない。
const ResourceRules = (() => {
 const sources={
  schoolAge:'https://www.city.suginami.tokyo.jp/s036/8137.html',
  day:'https://www.cfa.go.jp/assets/contents/node/basic_page/field_ref_resources/b27810b0-7802-444c-a95d-22841bdf3eca/94eecc1f/20260423_policies_shougaijishien_shisaku_jimushori_yoryo_54.pdf#page=16',
  cap:'https://www.cfa.go.jp/policies/shougaijishien/shisaku/futan',
  management:'https://www.cfa.go.jp/assets/contents/node/basic_page/field_ref_resources/b27810b0-7802-444c-a95d-22841bdf3eca/46345264/20260402_policies_shougaijishien_shisaku_jimushori_yoryo_49.pdf#page=55',
  preschool:'https://www.city.suginami.tokyo.jp/documents/22657/0-2.pdf',
  medical:'https://www.city.suginami.tokyo.jp/documents/1024/1.pdf#page=102',
  nurse:'https://www.mhlw.go.jp/content/12400000/001686845.pdf',
  medicalShare:'https://www.mhlw.go.jp/wp/hakusyo/kousei/25-2/dl/zentai.pdf#page=29',
  sazankaFee:'https://cocon.ltd/ippo/coconavi_suginami/',
  nannaru:'https://nannaru-houkan.com/about/',
  linie:'https://linie-group.jp/service/stationkids/',
  indigo:'https://indigo-study-square.com/tuition-fee/',
  sakuranbo:'https://www.sakuranbo-class.com/course/schoolchildren/',
  sakuranboPublic:'https://www.sakuranbo-class.com/news/%E3%80%90%E9%AB%98%E5%86%86%E5%AF%BA%E6%95%99%E5%AE%A4%E3%80%91%E6%9D%89%E4%B8%A6%E5%8C%BA%E5%AD%A6%E9%BD%A2%E6%9C%9F%E7%99%BA%E9%81%94%E6%94%AF%E6%8F%B4%E4%BA%8B%E6%A5%AD%E6%8C%87%E5%AE%9A%E4%BA%8B/',
  kumon:'https://www.kumon.ne.jp/kaihi/index.html',
  m:'https://m-school.info/service/',
  kololo:'https://kololo.jp/freeschool/',
  freeStudy:'https://www.futoukouportal.metro.tokyo.lg.jp/municipality-support/suginami/',
  place:'https://www.city.suginami.tokyo.jp/documents/22688/hp_r8nyuukaiannnai.pdf#page=39',
  carePlan:'https://www.city.suginami.tokyo.jp/documents/7981/r7hodei.pdf#page=10',
  sameTime:'https://www.cfa.go.jp/assets/contents/node/basic_page/field_ref_resources/2c5e1bb4-ee80-462b-992f-06f0d8c9b774/65f8ab1f/20260528_policies_shougaijishien_shisaku_r8hoshukaitei_28.pdf#page=10',
  subsidy:'https://tokyo-fs-support.metro.tokyo.lg.jp/'
 };
 const kindLabels={schoolAge:'杉並区学齢期発達支援（委託枠）',day:'放課後等デイサービス',childDev:'児童発達支援',schoolVisit:'保育所等訪問支援（園・学校）',homeDev:'居宅訪問型児童発達支援',nurse:'医療保険の訪問看護',clinic:'医療・心理診療',care:'居宅介護・移動支援',plan:'障害児相談支援（計画相談）'};
 const daily=new Set(['day','childDev','homeDev']);
 const welfare=new Set([...daily,'schoolVisit']);
 const yen=n=>Number(n).toLocaleString('ja-JP')+'円';
 const statusLabels={free:'利用料0円（条件・実費確認）',conditional:'条件によって0円／負担額変動',paid:'有料・自己負担あり',unknown:'料金要確認',assistance:'助成・貸付（料金対象外）'};
 function kinds(d,p={}){
   const c=d.sourceCategory||'', t=d.serviceType||'', g=p.grade, mode=p.mode||'';
   if(/学齢期発達支援事業（杉並区委託）/.test(c)||t==='schoolAge'||d.id==='r8')return ['schoolAge'];
   if(t==='nurse'||t==='clinic')return [t];
   if(t==='care'||/居宅介護・移動支援/.test(c))return ['care'];
   if(t==='plan'||/障害児相談支援・計画相談/.test(c))return ['plan'];
   let options=[];
   if(t==='schoolVisit'||/保育所等訪問支援/.test(c)||String(d.additionalModes||'').includes('園・学校訪問'))options.push('schoolVisit');
   if(t==='homeDev'||/居宅訪問型児童発達支援/.test(c))options.push('homeDev');
   if(t==='day'&&!/現行指定は要確認/.test(c))options.push('day');
   if(t==='childDev'||(/児童発達支援/.test(c)&&!/居宅訪問型児童発達支援/.test(c)))options.push('childDev');
   if(!options.length)return [t||'other'];
   if(mode==='園・学校訪問')return options.includes('schoolVisit')?['schoolVisit']:options;
   if(mode==='訪問'&&options.includes('homeDev'))return ['homeDev'];
   if(mode==='通所')options=options.filter(x=>x!=='schoolVisit'&&x!=='homeDev');
   if(g==='0')options=options.filter(x=>x!=='day');
   else if(g!==''&&g!=null)options=options.filter(x=>x!=='childDev');
   return options.length?options:[t||'other'];
 }
 function flagsForKind(k,p,extraActive=[]){
   const active=new Set([...(p.active||[]),...extraActive]);
   const rows=p.rows||[], pref=p.preferredDays||[], out=[];
   function add(level,title,detail,source){out.push({level,title,detail,source});}
   if(k==='schoolAge'){
     if(active.has('day'))add('block','区委託枠は併用不可','放課後等デイ利用中は杉並区学齢期発達支援の対象外。切替または事業所の別契約の自費コースを相談。',sources.schoolAge);
     if(p.placement==='fixed'||p.placement==='special')add('block','対象外の在籍形態','固定の特別支援学級・特別支援学校は区委託事業の対象条件を満たさない。巡回型の特別支援教室とは別。',sources.schoolAge);
     if(p.residency==='other')add('block','居住要件対象外','杉並区内に住所があることが要件。',sources.schoolAge);
     if(!out.some(x=>x.level==='block'))add('review','区の利用決定が必要','杉並区在住、小1〜3、発達障害の診断、区基準の知能検査所見、区の判断。月4回まで。固定学級・放デイ利用中は対象外。特別支援教室（巡回）は固定学級と区別。',sources.schoolAge);
   }
   if(k==='day'&&p.dayCap!==''&&p.dayCap!=null&&p.dayUsed!==''&&p.dayUsed!=null&&p.dayAdd!==''&&p.dayAdd!=null){
     const cap=Number(p.dayCap),used=Number(p.dayUsed),addDays=Number(p.dayAdd);
     if([cap,used,addDays].every(v=>Number.isInteger(v)&&v>=0&&v<=31)){
       if(used+addDays>cap)add('block','放デイの月間支給日数を超過','支給 '+cap+'日、予定済み '+used+'日、追加 '+addDays+'日。現在の支給日数内で組み替えるか、区に変更を相談。',sources.day);
       else if(addDays>0)add('review','放デイの支給日数内（入力上）','支給 '+cap+'日、予定済み '+used+'日、追加 '+addDays+'日。残り '+(cap-used-addDays)+'日。同日重複・契約日数は別に確認。',sources.day);
     }
   }
   if(k==='day'&&active.has('schoolAge'))add('block','区委託枠と併用不可','学齢期発達支援の区委託枠を利用中なら放デイに切り替える際に区へ相談。自費の塾・療育は別。',sources.schoolAge);
   if(k==='schoolAge'&&active.has('schoolAge'))add('review','月4回の事業全体の利用枠','複数受託先の利用可否・回数は区へ確認。',sources.schoolAge);
   if(daily.has(k)&&[...daily].some(x=>active.has(x))){
     const used=rows.filter(r=>daily.has(r.type)), usedDays=[...new Set(used.flatMap(r=>r.days||[]))], overlap=pref.filter(d=>usedDays.includes(d));
     if(pref.length&&overlap.length===pref.length)add('block','希望曜日は同日利用不可','記録された通所支援と希望曜日が全て重複（'+overlap.join('・')+'）。同日算定不可。別日を選び、支給日数を確認。',sources.day);
     else if(overlap.length)add('review','一部の曜日は同日利用不可',overlap.join('・')+'は既存の通所支援と重なる。別日なら支給決定等に応じて併用を検討。',sources.day);
     else add('review','別日なら併用を検討','同一日の複数の通所支援の算定不可。別日・支給日数・契約・負担上限管理を確認。曜日が未入力なら重複不明。',sources.day);
   }
   if(k==='schoolVisit'&&active.has('schoolVisit'))add('review','保育所等訪問支援は同日複数回算定不可','複数事業所の契約・訪問日は調整が必要。',sources.day);
   if((k==='schoolVisit'&&[...daily].some(x=>active.has(x)))||(daily.has(k)&&active.has('schoolVisit')))add('review','園・学校訪問は別制度枠で調整','自治体が必要と認め支給決定し、同一時間帯でなければ児発・放デイと保育所等訪問支援は同日算定可能。',sources.day);
   if(k==='nurse'&&active.has('nurse'))add('block','訪問看護の複数事業所は原則不可','医療保険では他事業所を利用中の算定は原則不可。特別指示等の例外は主治医・保険者・事業所に確認。単純な追加利用ではなく切替候補。',sources.nurse);
   if((k==='nurse'&&[...welfare].some(x=>active.has(x)))||(welfare.has(k)&&active.has('nurse')))add('review','訪問看護との組み合わせは個別調整','医療保険と障害児通所支援は別制度。一律の併用禁止ではないが、医師の指示・支給決定・時間帯・提供場所・請求を事業所間で確認。',sources.day);
   if((k==='care'&&[...welfare].some(x=>active.has(x)))||(welfare.has(k)&&active.has('care')))add('review','居宅介護は時間帯に注意','障害児通所支援と居宅介護は同一時間帯に算定できない。移動支援は自治体の条件を確認。',sources.sameTime);
   return out;
 }
 function fee(d,k,p={}){
   const make=(status,display,conditions,extras,source,min=null,max=null)=>({status,label:statusLabels[status],display,conditions,extras,source,min,max});
   const c=d.sourceCategory||'', n=d.name||'';
   if(k==='schoolAge'){
     const conditions='杉並区の利用決定が必要。小1〜3・対象要件・放デイ非利用等。月4回まで。一般の自費コースは別。';
     if(d.id==='r8'||n.includes('インディゴ'))return make('paid','受講料0円＋教材費 月4,950円',conditions,'公式掲載の教材費。自費クラスやその他の費用は別。',sources.indigo,4950,4950);
     return make('conditional','委託枠の利用料0円／自主事業との組み合わせは別途負担',conditions,'高円寺教室は月会費等無料と案内。荻窪を含む最新の教材費・維持費・自主事業の有無は各教室へ確認。',sources.schoolAge,0,null);
   }
   if(welfare.has(k)){
     const base='受給者証・支給決定。原則サービス費の1割と受給者証記載の月額上限のうち低い額。複数事業所の対象利用料は上限管理。';
     const extras='食費・おやつ・教材・行事・送迎等の実費は別。事業所ごとの内訳を確認。';
     if(k!=='day'&&p.grade==='0'&&p.residency==='suginami')return make('free','対象の就学前児の利用者負担0円',base+' 杉並区の0〜2歳助成（2025年9月〜）と国の3〜5歳無償化の対象。受給者証の適用確認。',extras,sources.preschool,0,0);
     if(p.cap==='0')return make('free','受給者証の負担上限 0円',base,extras,sources.cap,0,0);
     if(p.cap==='4600'||p.cap==='37200'){const cap=+p.cap;return make('paid','利用料：月額上限 '+yen(cap)+'（実利用の1割との低い方）',base,extras,sources.cap,0,cap);}
     return make('conditional','利用料：0円／月上限4,600円／37,200円（所得区分）',base+' 生活保護・非課税は0円、課税所得割28万円未満は4,600円、それ以外37,200円。実額・減免は要確認。',extras,sources.cap,0,null);
   }
   if(k==='nurse'||k==='clinic'){
     const need=k==='nurse'?'医療上の必要性・主治医の指示書・保険適用が前提。':'保険診療・診療対象・予約条件を確認。';
     const extras=k==='nurse'?'保険外の交通・キャンセル・文書等は事業所に確認。':'文書料、保険外検査、選定療養費等は別。';
     const proof=p.medical==='yes'&&p.residency==='suginami';
     const src=n.includes('ナンナル')?sources.nannaru:n.includes('リニエ')?sources.linie:sources.medical;
     const share=p.grade==='0'?'原則2割':p.grade!==''&&p.grade!=null?'原則3割':'就学前2割、就学後3割';
     if(p.medical==='no')return make('paid','医療証なし：保険診療 '+share+'（他の公費助成は個別確認）',need+' 医療費助成が未申請なら自治体に相談。',extras,sources.medicalShare,null,null);
     if(proof)return make('conditional','医療証適用の保険診療分は自己負担0円の見込み',need+' 杉並区の子ども医療費助成は高校卒業相当まで。医療証の有効期間・対象・取扱いを確認。',extras,src,0,0);
     return make('conditional','保険診療 '+share+'／医療証等の適用時は0円の可能性',need+' 有効な医療証・居住自治体の助成範囲を確認。助成なしは保険の自己負担。',extras,src,0,null);
   }
   if(k==='care')return make('conditional','障害福祉サービスの所得別負担／移動支援は自治体別', '居宅介護の支給決定・移動支援の対象と自治体料金を個別確認。','実費別。障害児通所の枠と同じ上限とは限らない。',sources.cap,0,null);
   if(k==='plan')return make('free','障害児支援利用計画の作成は利用者負担なし','障害児相談支援として利用する場合。別サービスは別。','その他の費用を確認。',sources.carePlan,0,0);
   if(k==='money')return make('assistance',d.cost||'制度の支給・貸付条件を確認',d.eligibility||'申請・審査が必要。','対象費用・返済免除等の条件を確認。',n.includes('フリースクール')?sources.subsidy:d.url||'');
   if(k==='kumon'){const count=Math.max(1,Math.min(3,(p.wanted||[]).filter(s=>['国語','算数・数学','英語'].includes(s)).length||1)), price=8030*count;return make('paid','小学生 1教科月8,030円'+(count>1?'／希望'+count+'教科で月'+yen(price):''),'東京・神奈川の教室、教材費・税込、入会金なし。','英語開始時E-Pencil 7,700円、設備維持費等が発生する場合あり。',sources.kumon,price,price);}
   if(n==='Mスクール')return make('paid','月40,000円（月8日）／60,000円（フリー）','コース・受入条件による。東京都フリースクール助成は別申請。','入会金30,000円。税込。助成を自動差引しない。',sources.m,40000,60000);
   if(n.includes('コロロのフリースクール'))return make('paid','小学生 月49,500円（週1）／77,000円（毎日）','2026年度掲載。学年・コース・料金・受入を確認。助成は別申請。','入会等諸費用別。中高生などの料金は要確認。',sources.kololo,p.grade&&+p.grade<=6&&+p.grade>=1?49500:null,p.grade&&+p.grade<=6&&+p.grade>=1?77000:null);
   if(n==='さくらんぼ教室')return make('paid','一般の小学生コース 月21,000〜42,000円（会費）','クラス・回数・学年による。有料一般契約、区の委託枠とは異なる。','入会金16,500円、運営維持費1,320円、教材費660円、個別テキスト別（頻度・総額を要確認）。',sources.sakuranbo,p.grade&&+p.grade<=6&&+p.grade>=1?21000:null,null);
   if(n==='キッズリビングすぎなみ')return make('free','参加無料','杉並区内在住、生活困窮等の利用要件・申込。小学生は保護者送迎。','活動・交通等の費用は確認。',sources.freeStudy,0,0);
   if(/児童館$/.test(n))return make('free','通常の児童館利用は無料','児童館の通常利用。学童クラブとは異なる。','行事等の実費は確認。',sources.place,0,0);
   if(n.includes('さざんかステップアップ'))return make('conditional','通室料無料との地域支援情報あり（区に確認）','区内不登校児童・生徒、学年・教育相談等の利用手続。','活動・交通等の実費を確認。料金は二次情報のため区に再確認。',sources.sazankaFee,0,null);
   if(d.serviceType==='school'&&/区立|学園/.test(n)&&!/済美教育センター/.test(n))return make('free','公立義務教育の授業料は無料','就学・転学・通級の手続。利用契約型サービスではない。','給食・教材・行事等は別。',d.url||'',0,0);
   if(d.low===0&&d.high===0&&/^無料/.test(d.cost||''))return make('free',d.cost,d.eligibility||'利用条件確認。','実費の有無は確認。',d.url||'',0,0);
   if(typeof d.low==='number'&&d.low>0)return make('paid',d.cost||'有料',d.eligibility||'利用条件確認。','別途費用・適用条件を確認。',d.url||'',d.low,typeof d.high==='number'?d.high:null);
   return make('unknown',d.cost&&d.cost!=='要確認'?d.cost:'料金未確認（無料とは判定しない）',d.eligibility||'利用条件・料金を照会。','月額、入会金、教材・実費、助成の有無を確認。',d.url||'');
 }
 function checks(d,p){
   return kinds(d,p).map(k=>({kind:k,name:kindLabels[k]||'',fee:fee(d,k,p),flags:flagsForKind(k,p)}));
 }
 function blocked(v){return v.flags.some(f=>f.level==='block');}
 function feeMatch(f,filter,budget,includeUnknown){
   if(filter&&f.status!==filter)return false;
   if(!budget)return true;
   if(f.status==='assistance'||budget==='free'&&f.status==='paid')return false;
   const max=budget==='free'?0:+budget;
   if(f.min!=null&&f.min>max)return false;
   if(f.max!=null&&f.max<=max)return true;
   if(f.min===null||f.max===null||f.max>max)return !!includeUnknown;
   return false;
 }
 return {sources,kindLabels,statusLabels,daily,welfare,kinds,flagsForKind,fee,checks,blocked,feeMatch};
})();
