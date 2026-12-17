// Each topic has three actions and one check, in English, Hindi and Marathi.
const guideTopics={
setup:[
'Choose an owner username.|Create a password with at least 10 characters.|Enter the private setup key if requested and create the account.|Keep the key private. Create staff logins from Accounts.',
'मालिक का यूज़रनेम चुनें।|कम से कम 10 अक्षरों का पासवर्ड रखें।|यदि पूछा जाए तो निजी सेटअप कुंजी डालकर खाता बनाएँ।|कुंजी गुप्त रखें। कर्मचारियों के लॉगिन खाते अलग से बनाएँ।',
'मालकाचे वापरकर्तानाव निवडा.|किमान १० अक्षरांचा पासवर्ड ठेवा.|विचारल्यास खाजगी सेटअप किल्ली टाकून खाते तयार करा.|किल्ली गुप्त ठेवा. कर्मचाऱ्यांसाठी स्वतंत्र खाती तयार करा.'],
login:[
'Choose a language at the top.|Enter your own username and password.|Sign in. Your browser is identified automatically.|New staff should ask the owner for a login. First sign in while online.',
'ऊपर भाषा चुनें।|अपना यूज़रनेम और पासवर्ड डालें।|साइन इन करें। ब्राउज़र की पहचान अपने आप होगी।|नए कर्मचारी मालिक से लॉगिन लें। पहली बार इंटरनेट से जुड़कर साइन इन करें।',
'वर भाषा निवडा.|तुमचे वापरकर्तानाव आणि पासवर्ड भरा.|साइन इन करा. ब्राउझरची ओळख आपोआप होईल.|नवीन कर्मचाऱ्यांनी मालकाकडून लॉगिन घ्यावे. पहिल्यांदा इंटरनेट सुरू असताना साइन इन करा.'],
centre:[
'Choose a unit, quality and packing date. Stock and assignments always show current records.|Open Factory to inspect each motor. Record weekly RPM in Maintenance.|Analytics shows net packing, stock use and outstanding bills.|Warping covers all units. Motor status is manually entered.',
'यूनिट, क्वालिटी और पैकिंग तारीख चुनें। स्टॉक और काम का बँटवारा वर्तमान है।|फैक्टरी में मोटर देखें। रखरखाव में हर सप्ताह RPM भरें।|विश्लेषण में शुद्ध पैकिंग, खपत और बकाया देखें।|वार्पिंग सभी यूनिट का है। मोटर स्थिति मैन्युअल है।',
'युनिट, गुणवत्ता आणि पॅकिंग तारीख निवडा. साठा व कामाचे वाटप सध्याचे आहे.|कारखान्यात मोटर पाहा. देखभालीत दर आठवड्याला RPM नोंदवा.|विश्लेषणात निव्वळ पॅकिंग, वापर व बाकी पाहा.|वार्पिंग सर्व युनिटचे आहे. मोटर स्थिती हाताने नोंदवली जाते.'],
floor:[
'Select the unit and find the machine number.|Check motors A and B separately for quality, twist and worker.|Edit a motor or select a ready station to start packing.|Machine 1 can exist in both units. Check the unit code.',
'यूनिट और मशीन नंबर चुनें।|मोटर A और B की क्वालिटी, ट्विस्ट और कर्मचारी अलग-अलग जाँचें।|मोटर की सेटिंग बदलें या तैयार स्टेशन से पैकिंग शुरू करें।|दोनों यूनिट में मशीन 1 हो सकती है। यूनिट कोड देखें।',
'युनिट आणि मशीन क्रमांक निवडा.|A व B मोटरची गुणवत्ता, ट्विस्ट व कामगार स्वतंत्रपणे तपासा.|मोटरची सेटिंग बदला किंवा तयार स्टेशनवरून पॅकिंग सुरू करा.|दोन्ही युनिटमध्ये मशीन १ असू शकते. युनिट कोड तपासा.'],
packing:[
'Match the machine, motor and worker colour to the cones.|Enter the actual cone count, gross kg and empty carton kg. Check net kg before saving once.|Print the label after the final serial appears. Offline, keep the entry pending until it syncs.|16 kg gross − 0.700 kg carton − 15 tubes of 0.020 kg = 15 kg net. Never enter a pending carton again.',
'मशीन, मोटर और कर्मचारी का रंग कोन से मिलाएँ।|कोन की सही संख्या, कुल वजन और खाली कार्टन का वजन किलो में डालें। शुद्ध वजन जाँचकर एक बार सेव करें।|अंतिम नंबर मिलने पर लेबल छापें। ऑफलाइन एंट्री सिंक होने दें।|16 किलो − 0.700 किलो कार्टन − 15 ट्यूब × 0.020 किलो = 15 किलो शुद्ध। लंबित एंट्री दोबारा न करें।',
'मशीन, मोटर आणि कामगाराचा रंग कोनशी जुळवा.|कोनची खरी संख्या, एकूण वजन आणि रिकाम्या कार्टनचे वजन किलोत भरा. निव्वळ वजन तपासून एकदाच जतन करा.|अंतिम क्रमांक मिळाल्यावर लेबल छापा. ऑफलाइन नोंद सिंक होऊ द्या.|१६ किलो − ०.७०० किलो कार्टन − १५ ट्यूब × ०.०२० किलो = १५ किलो निव्वळ. प्रलंबित नोंद पुन्हा करू नका.'],
inventory:[
'Issue raw yarn to TFO by unit and quality.|For transfers, record dispatch first and receipt at the destination.|Scan a packed carton to see its history and assign company shares.|For 15 kg, shares of 9 kg and 6 kg must add back to 15 kg. Payroll stays unchanged.',
'यूनिट और क्वालिटी के अनुसार TFO को धागा जारी करें।|ट्रांसफर में पहले भेजना और फिर दूसरी यूनिट में प्राप्ति दर्ज करें।|कार्टन स्कैन कर इतिहास देखें और कंपनियों के हिस्से भरें।|15 किलो के हिस्से 9 और 6 किलो हों तो कुल 15 होगा। वेतन नहीं बदलेगा।',
'युनिट व गुणवत्तेनुसार TFO ला धागा द्या.|हस्तांतरणात आधी पाठवलेले व नंतर दुसऱ्या युनिटला मिळालेले वजन नोंदवा.|कार्टन स्कॅन करून इतिहास पाहा व कंपन्यांचे हिस्से भरा.|१५ किलोचे ९ व ६ किलो असे भाग केल्यास बेरीज १५ हवी. वेतन बदलत नाही.'],
warping:[
'Choose the warping machine and consuming company.|Scan each carton once, check the list and confirm dispatch.|Record usage and returns. Enter the physical balance for the intended month.|Count near the last Friday and use the actual counting date.',
'वार्पिंग मशीन और उपयोग करने वाली कंपनी चुनें।|हर कार्टन एक बार स्कैन करें, सूची जाँचें और भेजना पक्का करें।|खपत और वापसी लिखें। सही महीने में वास्तविक शेष भरें।|आखिरी शुक्रवार के आसपास गिनती करें और वास्तविक तारीख लिखें।',
'वार्पिंग मशीन आणि वापर करणारी कंपनी निवडा.|प्रत्येक कार्टन एकदा स्कॅन करा, यादी तपासा व पाठवण्याची खात्री करा.|वापर व परतावा नोंदवा. योग्य महिन्यासाठी प्रत्यक्ष शिल्लक भरा.|शेवटच्या शुक्रवारी किंवा जवळच्या दिवशी मोजणी करून खरी तारीख नोंदवा.'],
purchases:[
'Select the supplier and purchasing company.|Enter the invoice, line reference, quality, kg and total landed cost.|Record each payment and check the remaining bill amount.|Include freight, discounts and taxes once. Keep opening stock separate.',
'सप्लायर और खरीदने वाली कंपनी चुनें।|बिल, लाइन संदर्भ, क्वालिटी, किलो और कुल लागत डालें।|हर भुगतान दर्ज कर बकाया देखें।|भाड़ा, छूट और टैक्स एक बार जोड़ें। शुरुआती स्टॉक अलग रखें।',
'पुरवठादार आणि खरेदी करणारी कंपनी निवडा.|बिल, ओळ संदर्भ, गुणवत्ता, किलो आणि एकूण खर्च भरा.|प्रत्येक देयक नोंदवून बाकी तपासा.|वाहतूक, सवलत आणि कर एकदाच धरा. सुरुवातीचा साठा वेगळा ठेवा.'],
catalog:[
'Create a private code for each quality.|Set empty tube kg and the low-stock threshold.|Set a rate per kg for the twist, direction and effective date.|Use Edit rate for a correction. Review carton count and wages, then enter a reason.',
'हर क्वालिटी के लिए गुप्त कोड बनाएँ।|खाली ट्यूब का वजन किलो में और न्यूनतम स्टॉक भरें।|ट्विस्ट, दिशा और लागू तारीख के हिसाब से प्रति किलो दर तय करें।|दर बदलें में कार्टन और मज़दूरी का अंतर जाँचें और कारण लिखें।',
'प्रत्येक गुणवत्तेसाठी खास कोड तयार करा.|रिकाम्या ट्यूबचे वजन किलोत व किमान साठा भरा.|ट्विस्ट, दिशा व लागू तारखेनुसार किलोचा दर ठरवा.|दर बदला निवडा, कार्टन व मजुरीतील फरक तपासा आणि कारण लिहा.'],
workers:[
'Add the person, joining date, unit, colour and pay basis.|Link a worker login if needed and assign each motor.|At a pay change, record yarn on the machine and yarn waiting for heat setting.|For three machines, split the six motors between two workers, three each.',
'नाम, नियुक्ति तारीख, यूनिट, रंग और वेतन का आधार भरें।|ज़रूरत हो तो लॉगिन जोड़ें और मोटर सौंपें।|वेतन पद्धति बदलते समय मशीन पर और हीट सेटिंग के लिए रुका धागा दर्ज करें।|तीन मशीन की छह मोटर दो कर्मचारियों में तीन-तीन बाँटें।',
'नाव, रुजू तारीख, युनिट, रंग आणि वेतन पद्धत भरा.|गरज असल्यास लॉगिन जोडा व मोटर नेमा.|वेतन पद्धत बदलताना मशीनवरील व हीट सेटिंगची वाट पाहणारा धागा नोंदवा.|तीन मशीनच्या सहा मोटर दोन कामगारांना प्रत्येकी तीन वाटा.'],
payroll:[
'Choose a completed half-month and review packed net kg by packing date.|Use Engineer salary to add the engineer and select serviced units. Check absences, advances and changeover deductions.|Preview each slip, post it and record the actual payment separately.|Packing on 2 November is due on 26 November. Packing on 31 October is due on 11 November.',
'पूरा हुआ पखवाड़ा चुनें। पैकिंग की तारीख से शुद्ध किलो जाँचें।|इंजीनियर वेतन में यूनिट चुनें। अनुपस्थिति, एडवांस और कटौती जाँचें।|पर्ची देखकर दर्ज करें। वास्तविक भुगतान अलग दर्ज करें।|2 नवंबर की पैकिंग का वेतन 26 नवंबर और 31 अक्टूबर का 11 नवंबर को देय है।',
'पूर्ण झालेला पंधरवडा निवडा. पॅकिंगच्या तारखेनुसार निव्वळ किलो तपासा.|अभियंत्याचे वेतन विभागात युनिट निवडा. गैरहजेरी, उचल व कपात तपासा.|पावती पाहून नोंदवा. प्रत्यक्ष दिलेले पैसे वेगळे नोंदवा.|२ नोव्हेंबरचे वेतन २६ नोव्हेंबरला व ३१ ऑक्टोबरचे ११ नोव्हेंबरला देय आहे.'],
costs:[
'Select the unit and billing period.|Enter total meter kWh, the bill and the percentage used by TFO.|Record payments and other unit expenses separately.|For a shared ₹10,000 bill at 40%, TFO electricity costs ₹4,000.',
'यूनिट और बिल की अवधि चुनें।|मीटर की कुल यूनिट, बिल की राशि और TFO का प्रतिशत भरें।|भुगतान और बाकी खर्च अलग दर्ज करें।|₹10,000 के बिल में 40% हिस्सा हो तो TFO का खर्च ₹4,000 है।',
'युनिट आणि बिलाचा कालावधी निवडा.|मीटरचे एकूण युनिट, बिल व TFO चा टक्का भरा.|देयके आणि इतर खर्च वेगळे नोंदवा.|₹१०,००० च्या बिलात ४०% वाटा असल्यास TFO चा खर्च ₹४,००० आहे.'],
service:[
'Record weekly RPM for motor A or B and select who checked it.|Open a repair and describe the fault.|When complete, record downtime, additional cost and next service date.|Keep the monthly engineer fee separate from extra repair charges.',
'मोटर A या B का साप्ताहिक RPM और जाँचकर्ता दर्ज करें।|मरम्मत खोलकर खराबी लिखें।|काम पूरा होने पर बंद समय, अतिरिक्त खर्च और अगली सर्विस तारीख भरें।|मासिक इंजीनियर शुल्क को अतिरिक्त खर्च में दोबारा न जोड़ें।',
'मोटर A किंवा B चे साप्ताहिक RPM व तपासणारे नोंदवा.|दुरुस्तीची नोंद करून बिघाड लिहा.|काम झाल्यावर बंद वेळ, जादा खर्च व पुढील सेवेची तारीख भरा.|मासिक अभियंता शुल्क जादा खर्चात पुन्हा धरू नका.'],
reports:[
'Set the reporting dates.|Compare company purchases, assigned production and cost per kg.|Investigate unassigned cartons before printing or exporting.|If output exceeds purchases, check opening stock, transfers and ownership records.',
'रिपोर्ट की तारीखें तय करें।|कंपनी की खरीद, आवंटित उत्पादन और प्रति किलो लागत मिलाएँ।|प्रिंट या एक्सपोर्ट से पहले बिना आवंटन वाले कार्टन जाँचें।|उत्पादन खरीद से अधिक हो तो शुरुआती स्टॉक, ट्रांसफर और हिस्से देखें।',
'अहवालाच्या तारखा निवडा.|कंपनीची खरेदी, वाटलेले उत्पादन व किलोचा खर्च तपासा.|छपाई किंवा निर्यातीपूर्वी वाटप न झालेले कार्टन पाहा.|खरेदीपेक्षा उत्पादन अधिक असल्यास सुरुवातीचा साठा, हस्तांतरण व वाटप तपासा.'],
alerts:[
'Read the outstanding reminders.|Open the relevant register and verify the issue.|Update the record there and check the alert again.|Check pending packing entries before resetting carton numbers.',
'बाकी सूचनाएँ पढ़ें।|संबंधित रजिस्टर में समस्या जाँचें।|वहाँ रिकॉर्ड सुधारकर सूचना फिर देखें।|कार्टन नंबर रीसेट करने से पहले लंबित पैकिंग जाँचें।',
'प्रलंबित सूचना वाचा.|संबंधित नोंदवहीत समस्या तपासा.|तिथे नोंद दुरुस्त करून सूचना पुन्हा पाहा.|कार्टन क्रमांक पुन्हा सुरू करण्यापूर्वी प्रलंबित पॅकिंग तपासा.'],
factory:[
'Name the factory units.|Add each company that buys or uses yarn.|Add machines by unit with the actual starting number, spindle count and start date.|Numbering can start at 1 in each unit. Set up both motors on the machine floor.',
'यूनिट के नाम रखें।|धागा खरीदने या इस्तेमाल करने वाली कंपनियाँ जोड़ें।|हर यूनिट में शुरुआती नंबर, स्पिंडल संख्या और चालू होने की तारीख से मशीनें जोड़ें।|हर यूनिट में नंबर 1 से शुरू हो सकते हैं। मशीन पेज पर दोनों मोटर सेट करें।',
'युनिटना नावे द्या.|धागा खरेदी किंवा वापर करणाऱ्या कंपन्या जोडा.|प्रत्येक युनिटमध्ये पहिला क्रमांक, स्पिंडल संख्या व सुरू झाल्याची तारीख देऊन मशीन जोडा.|प्रत्येक युनिटमध्ये १ पासून क्रमांक देता येतात. मशीन पानावर दोन्ही मोटर सेट करा.'],
people:[
'Create an individual username and password.|Choose helper or worker and assign the unit.|Link a worker to their staff profile and assign motors before packing.|Owner-created logins work immediately. Disable access when someone leaves.',
'हर व्यक्ति का अलग यूज़रनेम और पासवर्ड बनाएँ।|हेल्पर या कर्मचारी और यूनिट चुनें।|पैकिंग से पहले कर्मचारी का लॉगिन प्रोफाइल से जोड़कर मोटर दें।|मालिक के बनाए खाते तुरंत चलते हैं। नौकरी छोड़ने पर खाता बंद करें।',
'प्रत्येकासाठी वेगळे वापरकर्तानाव आणि पासवर्ड तयार करा.|मदतनीस किंवा कामगार व युनिट निवडा.|पॅकिंगपूर्वी कामगाराचे खाते त्याच्या नोंदीशी जोडून मोटर नेमा.|मालकाने तयार केलेले खाते लगेच चालते. काम सोडल्यावर खाते बंद करा.'],
devices:[
'Match each login with its device code and last activity.|Sync any pending cartons before retiring a tablet.|Revoke the matching registration when it leaves service.|A new browser profile can have a new code. Disable the account to block all its logins.',
'लॉगिन को डिवाइस कोड और पिछले उपयोग से मिलाएँ।|टैबलेट हटाने से पहले लंबित कार्टन सिंक करें।|सही डिवाइस की अनुमति हटाएँ।|नए ब्राउज़र में नया कोड हो सकता है। सभी लॉगिन रोकने के लिए खाता बंद करें।',
'लॉगिन, डिव्हाइस कोड व शेवटचा वापर जुळवा.|टॅबलेट काढण्यापूर्वी प्रलंबित कार्टन सिंक करा.|योग्य डिव्हाइसची परवानगी काढा.|नवीन ब्राउझरला वेगळा कोड मिळू शकतो. सर्व लॉगिन थांबवण्यासाठी खाते बंद करा.'],
activity:[
'Search recent entries by username or action.|Check the time, device and affected record.|Open the matching register to confirm the details.|For a disputed entry, note the time and reference before making a correction.',
'यूज़रनेम या काम से हाल की एंट्री खोजें।|समय, डिवाइस और संबंधित रिकॉर्ड देखें।|सही रजिस्टर खोलकर विवरण मिलाएँ।|विवाद हो तो सुधार से पहले समय और संदर्भ लिख लें।',
'नाव किंवा कृतीनुसार अलीकडील नोंदी शोधा.|वेळ, डिव्हाइस व संबंधित नोंद पाहा.|योग्य नोंदवही उघडून तपशील जुळवा.|शंका असल्यास बदलापूर्वी वेळ आणि संदर्भ लिहून ठेवा.'],
backup:[
'Sync tablets and check the most recent backup date.|Save an encrypted copy with a separate passphrase.|Verify the file. For nightly copies, pair the factory PC and run the Windows receiver.|Keep the passphrase separate. Check that a new file actually reaches the PC.',
'टैबलेट सिंक कर आखिरी बैकअप की तारीख देखें।|अलग पासफ्रेज़ से सुरक्षित कॉपी सेव करें।|फाइल जाँचें। हर रात के लिए PC जोड़कर Windows रिसीवर चलाएँ।|पासफ्रेज़ अलग रखें। PC पर नई फाइल आई है या नहीं जाँचें।',
'टॅबलेट सिंक करून शेवटच्या बॅकअपची तारीख पाहा.|वेगळ्या पासफ्रेजने सुरक्षित प्रत जतन करा.|फाइल तपासा. रोज रात्रीच्या प्रतीसाठी PC जोडून Windows रिसीव्हर चालवा.|पासफ्रेज वेगळा ठेवा. PC वर नवीन फाइल आली का ते तपासा.']
};

function setGuide(topic,owner=false){
 const dialog=el('guide'),open=el('guideOpen'),box=el('guideBody');
 if(!owner){
   if(dialog.open)dialog.close();
   box.textContent='';
 }
 const title=words3('How to use','कैसे इस्तेमाल करें','कसे वापरावे');
 open.hidden=false;
 open.textContent=title;
 el('guideTitle').textContent=title;
 el('guideClose').setAttribute('aria-label',words3('Close','बंद करें','बंद करा'));
 el('guideClose').onclick=()=>dialog.close();
 function show(k){
   const [a,b,c,tip]=words3(...guideTopics[k]).split('|');
   const choices=owner?'<select aria-label="'+words3('Guide topic','विषय','विषय')+'">'+pages.map(p=>'<option value="'+p+'" '+(k===p?'selected':'')+'>'+escapeText(t(p))+'</option>').join('')+'</select>':'<h2>'+escapeText(t(k))+'</h2>';
   box.innerHTML=choices+'<ol>'+[a,b,c].map(s=>'<li>'+escapeText(s)+'</li>').join('')+'</ol><p>'+escapeText(tip)+'</p>';
   if(owner)box.querySelector('select').onchange=e=>{show(e.target.value);box.querySelector('select').focus()};
   dialog.scrollTop=0;
 }
 open.onclick=()=>{show(topic);dialog.showModal()};
}
