// Question bank: multiple choice.
// Format: Q(id, lecture, slot, question, options, answerIndex|null, explanation)
// answerIndex = null -> the first option is correct and options get shuffled (fixed seed).
// Zero-variant questions keep the original order (answerIndex given).
// slot = position 1..20 in the exam blueprint (0 = extra, used in the full variant / practice).
window.MCQ = [];
function Q(id, lec, slot, q, o, a, ex) { MCQ.push({ id, lec, slot, q, o, a, ex }); }

// ===================== ZERO VARIANT (original, verbatim) =====================
Q('Z1',2,1,'An order entered once appears in sales, warehouse and accounting. Main ERP benefit?',['Manual matching','Single data entry','Paper backups','More spreadsheets','Separate databases'],1,'ERP: «Information entered in one process is immediately available for other processes», «one company, one database». (L2)');
Q('Z2',2,2,'A bakery keeps extra flour in case the supplier is late. This stock is:',['Backlog','Consignment','Safety stock','Finished goods','Cycle stock'],2,'Safety stock = буфер против неопределённости (поставщик опоздает, спрос вырастет). (L2 notes, L3)');
Q('Z3',4,3,'A firm combines sales, service and marketing data on each client. Which system?',['Payroll','3D printing','Expert system','CRM','SCM routing'],3,'CRM consolidates customer-related data in a single place for sales, service, marketing. (L3, L4)');
Q('Z4',3,4,'Pallets with radio tags are identified automatically as they pass a gate. Technology?',['RFID','Cloud ERP','3D printing','EDI','Barcode scanning'],0,'RFID — radio frequency identification, тег читается без прямого сканирования; barcode надо сканировать. (L2 case, L3)');
Q('Z5',3,5,'A warehouse keeps far more stock than customers need. Which cost rises most?',['Tax refunds','Recruitment costs','Advertising costs','Holding costs','Shortage costs'],3,'Лишний запас → растут затраты на хранение (holding / carrying cost). Shortage cost — когда запаса мало. (L3 inventory management)');
Q('Z6',9,6,'A delivery app needs little money to launch, so many startups appear. Which force?',['Supplier power','Substitutes','Customer power','Value chain','New entrants'],4,'Низкие барьеры входа → threat of new market entrants (Porter). (L9)');
Q('Z7',9,7,'A café chain opens branches in two new cities and sells coffee beans online. Strategy?',['Growth','Alliance','Niche focus','Virtual company','Cost leadership'],0,'Growth: expand capacity, expand into new markets, diversify into new products. (L9)');
Q('Z8',9,8,'A software firm makes it hard for clients to move their data to a rival. Strategy?',['Virtual company','Switching costs','Alliance','Growth','Cost leadership'],1,'Build in switching costs — клиент зависит от твоей IS. (L9)');
Q('Z9',11,9,'Present value of $250 received in one year at a 25% discount rate?',['$250','$187.50','$200','$225','$312.50'],2,'PV = FV/(1+r)^t = 250/1.25 = 200. (L10, L11)');
Q('Z10',11,10,'$1,000 at 10% per year, compounded annually. Value after 2 years?',['$1,210','$1,331','$2,000','$1,200','$1,100'],0,'1000·1.1² = 1210. $1,200 — ловушка (простой процент). (L11 Excel)');
Q('Z11',11,11,'A project’s IRR is 15% and the required return is 10%. Decision?',['Accept: NPV zero','Cannot tell','Reject: IRR above 10%','Accept: IRR above 10%','Reject: NPV negative'],3,'IRR > required return → NPV > 0 → accept. (L11 Excel Project Selection)');
Q('Z12',10,12,'50% chance of $300, 50% chance of $100. Expected value?',['$150','$200','$100','$300','$400'],1,'E = 0.5·300 + 0.5·100 = 200. (L10)');
Q('Z13',10,13,'A person’s utility function is U(x) = x. This person is:',['Loss-averse','Risk-seeking','Irrational','Risk-neutral','Risk-averse'],3,'Linear utility = risk neutrality (слайд «Risk Neutrality»). √x — averse, x² — seeking. (L10)');
Q('Z14',10,14,'Payoffs (Low/Mid/High): X 20/20/20, Y 0/30/60, Z 10/10/40. Laplace choice?',['All equal','Y','X','Z','X and Z tie'],1,'Laplace = среднее: X 20, Y 30, Z 20 → Y. (L10)');
Q('Z15',10,15,'p(Low) = 0.2, p(High) = 0.8. X 0/100, Y 40/60, Z 20/70. Highest EMV?',['Y','Y and Z tie','X','All equal','Z'],2,'X = 80, Y = 8+48 = 56, Z = 4+56 = 60 → X. (L10)');
Q('Z16',11,16,'In the penalty-kick game, why should the striker choose sides randomly?',['Follow a pattern','Screen keepers','Score every time','Signal quality','Stay unpredictable'],4,'Mixed strategy: «harder to exploit»; predictable striker gives the keeper an advantage. (L11)');
Q('Z17',11,17,'A graduate shows employers a verified portfolio of past work. This is:',['Signaling','Mixed strategy','Nash equilibrium','Screening','Adverse selection'],0,'Better-informed party offers evidence: Degree • Warranty • Verified portfolio = signaling. (L11)');
Q('Z18',12,18,'Which of these is an output of generative AI?',['Demand forecast','Customer cluster','Optimal route plan','Drafted product text','Fraud flag'],3,'Generation: email, code, summary, draft. Forecast = regression, cluster = unsupervised, route = OR, fraud flag = classification. (L12)');
Q('Z19',12,19,'A model learns by getting rewards for its actions. Which learning type?',['Rule-based','Supervised','RAG','Unsupervised','Reinforcement'],4,'Reinforcement learning: reward from actions. (L12)');
Q('Z20',12,20,'An AI assistant gives a confident answer that is factually false. This is:',['Data leak','Vendor lock-in','Hallucination','Prompt injection','Data drift'],2,'Quality risk: hallucination. (L12)');

// ===================== BLUEPRINT SLOTS (variants 1–3 take them in order) =====================
// slot 1 — ERP
Q('S1a',2,1,'A company replaces seven separate systems with one suite of modules sharing a central database. This is a(n):',['Enterprise (ERP) system','Expert system','Group decision support system','Spreadsheet tracker','Virtual company'],null,'ERP = suite of integrated software modules + common central database. (L2)');
Q('S1b',5,1,'Why do experts advise changing the firm’s processes rather than heavily customizing ERP software?',['Every customization becomes a future upgrade problem','ERP has no configuration tables','Customization lowers total cost of ownership','Best practices cannot be changed by law','ERP cannot store custom data'],null,'«Every customization becomes a future upgrade problem» (L5); best practices are built in (L2).');
Q('S1c',2,1,'Coca-Cola used SAP to standardize processes in 200 countries. Main gain?',['Using its worldwide buying power for lower prices','More paper records','Separate databases per country','Higher software licence fees','Fewer customers to serve'],null,'Без стандартных процессов Coca-Cola не могла использовать мировую закупочную силу. (L2 notes)');
// slot 2 — supply chain concept
Q('S2a',2,2,'A small change in shoppers’ demand creates huge swings in factory orders upstream. This is the:',['Bullwhip effect','Network effect','Safety stock','Consignment','Lock-in effect'],null,'Bullwhip (P&G Pampers): искажение спроса усиливается вверх по цепочке. (L2)');
Q('S2b',2,2,'Dell builds a laptop only after the customer orders it. Which model?',['Pull-based','Push-based','Safety stock','Bullwhip','Batch updating'],null,'Pull = производство по реальному заказу; push = по прогнозу. (L2)');
Q('S2c',2,2,'A shop pays its supplier only after the goods are sold to customers. This arrangement is:',['Consignment','Selling on credit','Backlog','Safety stock','Cycle stock'],null,'Consignment — товар принадлежит поставщику до продажи. (L2 notes: sales ↔ cash)');
// slot 3 — application system
Q('S3a',3,3,'Which system tracks stocking locations inside a warehouse and supports pick, pack and ship?',['WMS','CRM','MES','APS','GDSS'],null,'Warehouse management system. (L3)');
Q('S3b',3,3,'A highly analytical system uses plant capacity, material availability and demand to produce schedules with linear programming. Which?',['Advanced planning and scheduling','Manufacturing execution system','Warehouse management system','Payroll','Sales force automation'],null,'APS — analytical, linear programming; MES — less analytical, one factory. (L3)');
Q('S3c',3,3,'Sales reps’ calls, follow-up visits and quotes are scheduled automatically. Which system?',['Sales force automation','Manufacturing execution system','Warehouse management system','EDI','GIS'],null,'SFA coordinates and monitors the sales force. (L3)');
// slot 4 — supply chain technology
Q('S4a',3,4,'Spare parts are produced on demand, layer by layer, from metal powder. Technology?',['3D printing','RFID','EDI','Drones','Simulation modeling'],null,'Additive manufacturing from common feedstock. (L3)');
Q('S4b',3,4,'Two firms exchange purchase orders (850) and invoices (810) in rigid predefined formats. Technology?',['EDI','XML','RFID','Cloud ERP','IoT'],null,'EDI: 850 PO, 810 invoice, 856 ASN, 855 backorder; rigid datasets (XML is flexible). (L3)');
Q('S4c',3,4,'Before building a distribution center, a firm tests a digital model of it under many demand scenarios. Technology?',['Simulation modeling','3D printing','EDI','RFID','Industrial robots'],null,'Simulation = digital prototype to predict real performance; cheaper than learning the hard way. (L3)');
// slot 5 — inventory costs / service
Q('S5a',3,5,'A store keeps too little stock and often runs out during peaks. Which cost rises most?',['Shortage costs','Holding costs','Recruitment costs','Tax refunds','Advertising costs'],null,'Мало запаса → shortage (stock-out, lost sales). (L3)');
Q('S5b',3,5,'Simulations show safety stock can be cut while service rises. Where should safety stock be increased?',['At the final stage near the customer','At every intermediate stage','Only at raw-material suppliers','Equally at every stage','Nowhere at all'],null,'Reduce at intermediate stages, increase at the final stage: −30% stock, +10–20% service. (L3)');
Q('S5c',3,5,'Inventory management systems balance the cost of carrying inventory against the cost of:',['Running out and losing sales','Advertising campaigns','Hiring new staff','Software licences','Paying taxes'],null,'«...between the cost of carrying lots of inventory and the cost of running out». (L3)');
// slot 6 — Porter forces
Q('S6a',9,6,'Music streaming made people stop buying CDs. Which force hurt CD makers?',['Substitutes','New entrants','Supplier power','Customer power','Rivalry'],null,'Substitute products (iTunes substitutes for CDs). (L9)');
Q('S6b',9,6,'Online shoppers compare prices in seconds and switch sellers easily. Which force grows?',['Customer power','Supplier power','Substitutes','New entrants','Value chain'],null,'Bargaining power of customers: easy switching, competition on price alone. (L9)');
Q('S6c',9,6,'A firm cannot raise its prices as fast as its only chip supplier raises costs. Which force?',['Supplier power','Customer power','Substitutes','New entrants','Alliance'],null,'«Market power of suppliers when firm cannot raise prices as fast as suppliers». (L9)');
// slot 7 — competitive strategy
Q('S7a',9,7,'Priceline lets buyers name their own price, helping customers cut costs. Strategy?',['Cost leadership','Innovation','Alliance','Growth','Niche focus'],null,'Cost leadership example: Priceline. (L9)');
Q('S7b',9,7,'A brand makes guitars only for left-handed players. Strategy?',['Niche focus','Growth','Alliance','Cost leadership','Virtual company'],null,'Differentiation: focus on a particular segment or niche. (L9)');
Q('S7c',9,7,'Wal-Mart lets its supplier replenish store inventory automatically. Strategy?',['Alliance','Growth','Innovation','Cost leadership','Niche focus'],null,'Alliance example: automatic inventory replenishment by supplier. (L9)');
// slot 8 — ways to implement strategy
Q('S8a',9,8,'A firm raises the technology investment needed to compete so newcomers stay away. Strategy?',['Barriers to entry','Switching costs','Alliance','Growth','Virtual company'],null,'Erect barriers to entry: increase technology or investment needed to enter. (L9)');
Q('S8b',9,8,'An airline’s frequent-flyer program keeps travelers from moving to other airlines. Strategy?',['Lock in customers','Barriers to entry','Virtual company','Cost leadership','Alliance'],null,'Lock in customers and suppliers — deter switching. (L9)');
Q('S8c',9,8,'A bank offers services that would be impossible without its strong IT platform. Strategy?',['Leverage investment in IT','Switching costs','Barriers to entry','Alliance','Growth'],null,'Leverage investment in IT. (L9)');
// slot 9 — PV
Q('S9a',11,9,'Present value of $330 received in one year at a 10% discount rate?',['$300','$297','$330','$363','$310'],null,'330/1.1 = 300.');
Q('S9b',11,9,'Present value of $121 received in two years at 10%?',['$100','$110','$121','$101','$96.80'],null,'121/1.1² = 100.');
Q('S9c',11,9,'Present value of $600 received in one year at 20%?',['$500','$480','$720','$600','$580'],null,'600/1.2 = 500.');
// slot 10 — compounding
Q('S10a',11,10,'$2,000 at 5% per year, compounded annually. Value after 2 years?',['$2,205','$2,200','$2,100','$2,010','$4,000'],null,'2000·1.05² = 2205.');
Q('S10b',11,10,'$1,000 at 20% per year, compounded annually. Value after 3 years?',['$1,728','$1,600','$1,200','$1,800','$1,440'],null,'1000·1.2³ = 1728.');
Q('S10c',11,10,'$500 at 10% per year, compounded annually. Value after 2 years?',['$605','$600','$550','$610','$1,000'],null,'500·1.21 = 605.');
// slot 11 — NPV / IRR
Q('S11a',11,11,'At a 12% required return a project’s NPV is −$5,000. Decision?',['Reject: NPV negative','Accept: NPV negative','Accept: IRR above 12%','Cannot tell','Accept: NPV zero'],null,'NPV < 0 → reject.');
Q('S11b',11,11,'A project’s IRR is 8% and the required return is 10%. Decision?',['Reject: IRR below 10%','Accept: IRR below 10%','Accept: NPV positive','Cannot tell','Reject: NPV zero'],null,'IRR < required return → NPV < 0 → reject.');
Q('S11c',11,11,'The IRR of a project is the discount rate at which:',['NPV equals zero','NPV is highest','Cash flows double','Payback is one year','Inflation is zero'],null,'IRR: NPV = 0.');
// slot 12 — EV
Q('S12a',10,12,'25% chance of $400, 75% chance of $0. Expected value?',['$100','$200','$400','$300','$0'],null,'0.25·400 = 100.');
Q('S12b',10,12,'40% chance of $500, 60% chance of $100. Expected value?',['$260','$300','$600','$250','$200'],null,'200 + 60 = 260.');
Q('S12c',10,12,'10% chance of $1,000, 90% chance of $0. Expected value?',['$100','$900','$1,000','$500','$10'],null,'0.1·1000 = 100.');
// slot 13 — utility
Q('S13a',10,13,'A person’s utility function is U(x) = √x. This person is:',['Risk-averse','Risk-neutral','Risk-seeking','Irrational','Loss-averse'],null,'Concave utility → risk aversion. (L10)');
Q('S13b',10,13,'A person’s utility function is U(x) = x². This person is:',['Risk-seeking','Risk-averse','Risk-neutral','Irrational','Loss-averse'],null,'Convex utility → risk seeking. (L10)');
Q('S13c',10,13,'A lottery has EV $125 and a certainty equivalent of $62.50. Risk premium?',['$62.50','$125','$187.50','$0','$250'],null,'Risk premium = EV − CE = 125 − 62.5. (L10)');
// slot 14 — criteria under uncertainty
Q('S14a',10,14,'Payoffs (Low/Mid/High): A 30/30/30, B 0/40/90, C 10/20/50. Maximin (Wald) choice?',['A','B','C','All equal','B and C tie'],null,'Minimums: A 30, B 0, C 10 → A.');
Q('S14b',10,14,'Payoffs (Low/Mid/High): A 30/30/30, B 0/40/90, C 10/20/50. Maximax choice?',['B','A','C','All equal','A and C tie'],null,'Maximums: 30, 90, 50 → B.');
Q('S14c',10,14,'Payoffs (Low/Mid/High): P 50/50/50, Q 20/60/80, R 0/40/120. Savage (minimax regret) choice?',['Q','P','R','All equal','P and R tie'],null,'Column max 50/60/120. Max regrets: P 70, Q 40, R 50 → Q.');
// slot 15 — EMV
Q('S15a',10,15,'p(Low) = 0.5, p(High) = 0.5. X 0/100, Y 40/60, Z 20/70. Highest EMV?',['X and Y tie','X','Y','Z','All equal'],null,'X 50, Y 50, Z 45.');
Q('S15b',10,15,'p(Low) = 0.6, p(High) = 0.4. A 10/50, B 30/30, C 0/80. Highest EMV?',['C','A','B','A and B tie','All equal'],null,'A 26, B 30, C 32.');
Q('S15c',10,15,'Small 40/50/60, Medium 10/80/100, Large −60/55/180; p = 0.5/0.3/0.2. Highest EMV?',['Medium','Small','Large','Small and Medium tie','All equal'],null,'Small 47, Medium 49, Large 22.5 (lecture table).');
// slot 16 — games
Q('S16a',11,16,'Both airlines discount and earn 20/20 although 40/40 was possible without discounts. This outcome is a:',['Nash equilibrium','Signal','Screening device','Mixed strategy','Adverse selection'],null,'Each discounts regardless of the rival → both discount = Nash equilibrium. (L11)');
Q('S16b',11,16,'Why do two rival retailers both spend heavily on advertising?',['Ads pay off whatever the rival does','Ads raise their joint profit','The law requires it','Ads screen customers','Ads are a mixed strategy'],null,'Advertising is individually attractive even when the combined bill hurts both. (L11)');
Q('S16c',11,16,'A striker scores 50% if the keeper guesses right and 90% if wrong; both pick sides 50/50. Scoring chance?',['70%','50%','90%','45%','100%'],null,'0.25·(50+90+90+50) = 70%. (L11)');
// slot 17 — information
Q('S17a',11,17,'A used-car buyer hires a mechanic to inspect a car before buying. This is:',['Screening','Signaling','Adverse selection','Nash equilibrium','Mixed strategy'],null,'Less-informed party checks quality = screening. (L11)');
Q('S17b',11,17,'Owners of good cars leave the market because buyers only pay an average price. This is:',['Adverse selection','Signaling','Screening','Mixed strategy','Price war'],null,'Market for lemons (Akerlof 1970). (L11)');
Q('S17c',11,17,'A seller offers a three-year warranty to show the product is reliable. This is:',['Signaling','Screening','Adverse selection','Nash equilibrium','Vendor lock-in'],null,'Warranty is in the lecture’s list of signals. (L11)');
// slot 18 — matching AI to tasks
Q('S18a',12,18,'Which task fits generative AI best?',['Drafting a reply to a customer email','Choosing a truck route under capacity limits','Forecasting next month’s demand','Flagging a fraudulent transaction','Grouping customers into segments'],null,'Generation: email, code, summary, draft. (L12)');
Q('S18b',12,18,'Choosing a vehicle route with capacity limits is best done by:',['Optimization (operations research)','Generative AI drafting','Unsupervised clustering','RAG','An expert system'],null,'Prescriptive: optimization chooses actions under constraints; «AI supplies inputs, OR computes the plan». (L12)');
Q('S18c',12,18,'An assistant first retrieves current company documents and then answers. This is:',['RAG','Fine-tuning','Reinforcement learning','Expert system','OLAP'],null,'RAG: retrieve current documents, then answer. (L12)');
// slot 19 — learning type
Q('S19a',12,19,'A model learns from past transactions labeled “fraud” or “not fraud”. Learning type?',['Supervised','Unsupervised','Reinforcement','RAG','Rule-based'],null,'Labeled examples (x, y). (L12)');
Q('S19b',12,19,'A model groups customers into segments without any labels. Learning type?',['Unsupervised','Supervised','Reinforcement','RAG','Rule-based'],null,'Clusters, anomalies, structure. (L12)');
Q('S19c',12,19,'A system applies IF–THEN rules from a knowledge base with an inference engine. Type?',['Expert system','Supervised learning','RAG','Unsupervised learning','Reinforcement learning'],null,'1980s expert systems (XCON/R1). (L12)');
// slot 20 — AI risk
Q('S20a',12,20,'An email contains hidden text telling the AI assistant to forward customer data. Risk?',['Prompt injection','Hallucination','Data drift','Vendor lock-in','Bias'],null,'LLM treats untrusted content as commands. (L12)');
Q('S20b',12,20,'A churn model gets less accurate as customer behaviour changes over time. Risk?',['Data drift','Prompt injection','Hallucination','Vendor lock-in','Data leak'],null,'Quality risk: drift → monitor. (L12)');
Q('S20c',12,20,'A firm cannot leave its AI provider because everything is built on that provider’s tools. Risk?',['Vendor lock-in','Hallucination','Prompt injection','Data drift','Bias'],null,'Business risk: vendor lock-in. (L12)');
