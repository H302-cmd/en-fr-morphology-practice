/* MORPHÉ built-in banks: English word formation & French présent de l'indicatif. */
(function () {
  'use strict';

  function item(id, prompt, lemma, answer, hint, explanation, alternatives) {
    var answers = [answer].concat(alternatives || []);
    return {
      id: id,
      prompt: prompt,
      lemma: lemma,
      answer: answer,
      answers: answers,
      hint: hint,
      explanation: explanation,
      source: 'builtin'
    };
  }

  var EN = [
    item('en-001', "Her ___ (explain) of the theory was clear and convincing.", 'explain', 'explanation', '名词 · 作主语', "explain 是动词；去 e 加 -ation 构成名词 explanation，此处作句子主语。"),
    item('en-002', "The research findings are highly ___ (significance) for language teachers.", 'significance', 'significant', '形容词 · 作表语', "系动词 are 后接形容词；significance 变为 significant，表示“有意义的、显著的”。"),
    item('en-003', "Regular reading helps students ___ (large) their vocabulary.", 'large', 'enlarge', '动词 · help sb. do sth.', "large 加前缀 en- 构成动词 enlarge，意为“扩大”；help sb. (to) do sth. 后用动词原形。"),
    item('en-004', "The argument was presented in a ___ (logic) and orderly way.", 'logic', 'logical', '形容词 · 修饰名词 way', "logic 去 c 加 -al 构成形容词 logical。"),
    item('en-005', "The committee reached a ___ (decide) after a long discussion.", 'decide', 'decision', '名词 · 作 reached 的宾语', "decide 去 e 加 -sion 构成名词 decision；reach a decision 为固定搭配。"),
    item('en-006', "His ___ (able) to express complex ideas impressed the examiners.", 'able', 'ability', '名词 · 后接 to do', "able 变为名词 ability，表示“能力”；have the ability to do sth. 是常见结构。"),
    item('en-007', "The two approaches are ___ (fundamental) different in their assumptions.", 'fundamental', 'fundamentally', '副词 · 修饰形容词 different', "修饰形容词 different 需用副词；fundamental 直接加 -ly。"),
    item('en-008', "The researchers were able to ___ (identity) three recurring patterns in the data.", 'identity', 'identify', '动词 · be able to 后', "identity 是名词；去掉尾字母 y 加 -ify 构成动词 identify。"),
    item('en-009', "The new policy had a ___ (benefit) effect on student attendance.", 'benefit', 'beneficial', '形容词 · 修饰名词 effect', "benefit 去 t 加 -ial 构成形容词 beneficial。"),
    item('en-010', "The essay offers a ___ (critic) analysis of consumer culture.", 'critic', 'critical', '形容词 · 修饰名词 analysis', "critic 是名词；加 -al 构成形容词 critical。"),
    item('en-011', "The writer's main ___ (argue) is supported by recent evidence.", 'argue', 'argument', '名词 · 作主语', "argue 去 e 构成 argument，注意拼写中不要保留 e。"),
    item('en-012', "This evidence clearly ___ (strong) the writer's claim.", 'strong', 'strengthens', '动词 · 第三人称单数', "主语 This evidence 为单数，一般现在时谓语用第三人称单数 strengthens；strong 加 -en 构成动词 strengthen。"),
    item('en-013', "The study examines the ___ (relate) between class size and participation.", 'relate', 'relationship', '名词 · the ... between', "relate 加 -ion 构成 relation，再加 -ship 构成 relationship，表示“关系”。"),
    item('en-014', "The results were ___ (surprise) consistent across all three groups.", 'surprise', 'surprisingly', '副词 · 修饰形容词 consistent', "修饰形容词 consistent 用副词 surprisingly，表示“出人意料地”。"),
    item('en-015', "The author's ___ (judge) of the situation seems too harsh.", 'judge', 'judgment', '名词 · 所有格后', "judge 去 e 加 -ment 构成名词 judgment；英式英语也可拼作 judgement。", ['judgement']),
    item('en-016', "The task requires students to ___ (summary) the article in no more than 150 words.", 'summary', 'summarize', '动词 · require sb. to do', "summary 去掉尾字母 y 加 -ize 构成动词 summarize；英式英语也可拼作 summarise。", ['summarise']),
    item('en-017', "The instructions were ___ (clear) written, so few students made mistakes.", 'clear', 'clearly', '副词 · 修饰过去分词 written', "修饰 written 需用副词 clearly。"),
    item('en-018', "The survey reveals a ___ (grow) concern about online privacy.", 'grow', 'growing', '现在分词 · 作定语', "grow 加 -ing 构成现在分词 growing，修饰 concern，表示“日益增长的”。"),
    item('en-019', "The two theories are ___ (compatible): each contradicts the other.", 'compatible', 'incompatible', '否定前缀 · 语义相反', "冒号后说明二者互相矛盾，因此需加否定前缀 in-，构成 incompatible。"),
    item('en-020', "The results are ___ (consistency) with earlier research.", 'consistency', 'consistent', '形容词 · be ... with', "be consistent with 表示“与……一致”；consistency 去 y 加 -ent 构成 consistent。"),
    item('en-021', "The department decided to ___ (wide) the scope of the survey.", 'wide', 'widen', '动词 · decide to 后', "wide 加 -n 构成动词 widen，意为“拓宽”。"),
    item('en-022', "The editors asked for a ___ (reduce) in the length of the abstract.", 'reduce', 'reduction', '名词 · a ... in', "reduce 去 e 加 -tion 构成名词 reduction。"),
    item('en-023', "The candidate answered with complete ___ (honest).", 'honest', 'honesty', '名词 · 介词 with 后', "honest 加 -y 构成名词 honesty。"),
    item('en-024', "The study's ___ (conclude) was based on a small sample.", 'conclude', 'conclusion', '名词 · 所有格后', "conclude 去 e 加 -sion 构成名词 conclusion。"),
    item('en-025', "The internet has ___ (revolution) the way students access information.", 'revolution', 'revolutionized', '过去分词 · 现在完成时', "has 后接过去分词；revolution 加 -ize 再加 -d 构成 revolutionized；英式英语也可拼作 revolutionised。", ['revolutionised']),
    item('en-026', "The instructions are ___ (intend) for first-year students.", 'intend', 'intended', '过去分词 · 作表语', "be intended for 表示“专为……设计”；intend 加 -ed 构成过去分词。"),
    item('en-027', "The teacher encouraged ___ (depend) learning among her students.", 'depend', 'independent', '形容词 · 修饰 learning', "depend 加否定前缀 in- 和形容词后缀 -ent 构成 independent，表示“独立的”。"),
    item('en-028', "The essay's ___ (organize) is easy to follow.", 'organize', 'organization', '名词 · 所有格后', "organize 去 e 加 -ation 构成名词 organization；英式英语也可拼作 organisation。", ['organisation']),
    item('en-029', "The findings ___ (able) teachers to identify common errors.", 'able', 'enable', '动词 · enable sb. to do', "able 加前缀 en- 构成动词 enable，表示“使能够”。"),
    item('en-030', "The recommendation seems ___ (practice) and easy to implement.", 'practice', 'practical', '形容词 · 作表语', "practice 去 ce 加 -tical 构成形容词 practical，表示“切实可行的”。"),
    item('en-031', "The students were asked to ___ (analysis) the poem in pairs.", 'analysis', 'analyze', '动词 · be asked to 后', "analysis 是名词；变为动词 analyze；英式英语也可拼作 analyse。", ['analyse']),
    item('en-032', "The lecture was ___ (information) and well structured.", 'information', 'informative', '形容词 · 作表语', "information 去 -ion 加 -ative 构成形容词 informative，表示“信息丰富的”。"),
    item('en-033', "The study ___ (emphasis) the importance of feedback.", 'emphasis', 'emphasizes', '动词 · 第三人称单数', "主语 The study 为单数；emphasis 变为动词 emphasize（英式 emphasise），再加 -s。", ['emphasises']),
    item('en-034', "The report discusses the ___ (deep) of the current economic crisis.", 'deep', 'depth', '名词 · the ... of', "deep 变为名词 depth，表示“深度、严重程度”。"),
    item('en-035', "The argument is ___ (convince) because it relies on reliable data.", 'convince', 'convincing', '形容词 · 作表语', "convince 去 e 加 -ing 构成形容词 convincing，表示“有说服力的”。"),
    item('en-036', "The questionnaire was ___ (administer) to 200 first-year students.", 'administer', 'administered', '过去分词 · 被动语态', "was 后接过去分词构成被动语态；administer 直接加 -ed。"),
    item('en-037', "The author's ___ (assume) turned out to be wrong.", 'assume', 'assumption', '名词 · 所有格后', "assume 去 e 加 -ption 构成名词 assumption。"),
    item('en-038', "The topic is highly ___ (relevance) to current debates on education.", 'relevance', 'relevant', '形容词 · be ... to', "be relevant to 表示“与……相关”；relevance 去 -ce 加 -t 构成 relevant。"),
    item('en-039', "The students need to ___ (familiar) themselves with the citation system.", 'familiar', 'familiarize', '动词 · familiarize oneself with', "familiar 加 -ize 构成动词 familiarize；英式英语也可拼作 familiarise。", ['familiarise']),
    item('en-040', "The study offers a ___ (compare) analysis of the two education systems.", 'compare', 'comparative', '形容词 · 修饰 analysis', "compare 去 e 加 -ative 构成形容词 comparative，表示“比较的”。"),
    item('en-041', "The findings are ___ (exceed) important for curriculum designers.", 'exceed', 'exceedingly', '副词 · 修饰形容词 important', "exceed 加 -ingly 构成副词 exceedingly，表示“极其”。"),
    item('en-042', "The writer uses a ___ (vary) of examples to support the claim.", 'vary', 'variety', '名词 · a ... of', "vary 去 y 加 -iety 构成名词 variety；a variety of 表示“各种各样的”。"),
    item('en-043', "The two studies reach ___ (differ) conclusions.", 'differ', 'different', '形容词 · 修饰 conclusions', "differ 加 -ent 构成形容词 different。"),
    item('en-044', "Students should ___ (critical) evaluate the sources they find online.", 'critical', 'critically', '副词 · 修饰动词 evaluate', "修饰动词 evaluate 需用副词 critically。"),
    item('en-045', "The teacher's feedback was ___ (construct) rather than discouraging.", 'construct', 'constructive', '形容词 · 作表语', "construct 加 -ive 构成形容词 constructive，表示“建设性的”。")
  ];

  var FR = [
    item('fr-001', "Je ___ étudiant en licence de lettres.", 'être', 'suis', 'je · être', "être 的 je 形式是 suis；主语 je 后接表语 étudiant。"),
    item('fr-002', "Nous ___ beaucoup de travail cette semaine.", 'avoir', 'avons', 'nous · avoir', "avoir 的 nous 形式是 avons；cette semaine 表示当前阶段。"),
    item('fr-003', "Tu ___ au cours de français tous les matins.", 'aller', 'vas', 'tu · aller', "aller 的 tu 形式是 vas；aller 属于第三组不规则动词。"),
    item('fr-004', "Vous ___ les exercices avant le cours.", 'faire', 'faites', 'vous · faire', "faire 的 vous 形式是 faites，不以 -ez 结尾。"),
    item('fr-005', "Ils ___ de Lyon ce week-end.", 'venir', 'viennent', 'ils · venir', "venir 的 ils 形式是 viennent，词尾为 -iennent。"),
    item('fr-006', "Elle ___ le train de huit heures.", 'prendre', 'prend', 'elle · prendre', "prendre 的 elle 形式是 prend，保留词干中的 d。"),
    item('fr-007', "Je ___ mes amis au parc cet après-midi.", 'voir', 'vois', 'je · voir', "voir 的 je 形式是 vois。"),
    item('fr-008', "Nous ___ finir le rapport avant vendredi.", 'pouvoir', 'pouvons', 'nous · pouvoir', "pouvoir 的 nous 形式是 pouvons，词干为 pouv-。"),
    item('fr-009', "Tu ___ un café ou un thé ?", 'vouloir', 'veux', 'tu · vouloir', "vouloir 的 tu 形式是 veux。"),
    item('fr-010', "Vous ___ remettre le devoir lundi.", 'devoir', 'devez', 'vous · devoir', "devoir 的 vous 形式是 devez，词干为 dev-。"),
    item('fr-011', "Elles ___ la réponse depuis hier.", 'savoir', 'savent', 'elles · savoir', "savoir 的 elles 形式是 savent，词干为 sav-。"),
    item('fr-012', "Il ___ toujours la vérité à ses parents.", 'dire', 'dit', 'il · dire', "dire 的 il 形式是 dit。"),
    item('fr-013', "Nous ___ un roman français en ce moment.", 'lire', 'lisons', 'nous · lire', "lire 的 nous 形式是 lisons，词干为 lis-。"),
    item('fr-014', "J'___ une lettre à mon professeur.", 'écrire', 'écris', 'je · écrire', "écrire 的 je 形式是 écris。"),
    item('fr-015', "Ils ___ trop de café le matin.", 'boire', 'boivent', 'ils · boire', "boire 的 ils 形式是 boivent，词干为 boiv-。"),
    item('fr-016', "Tu ___ ton manteau sur la chaise.", 'mettre', 'mets', 'tu · mettre', "mettre 的 tu 形式是 mets。"),
    item('fr-017', "Nous ___ pour Paris demain matin.", 'partir', 'partons', 'nous · partir', "partir 的 nous 形式是 partons，属于 -ir 组中按词干变位的类型。"),
    item('fr-018', "Je ___ avec mes amis ce soir.", 'sortir', 'sors', 'je · sortir', "sortir 的 je 形式是 sors。"),
    item('fr-019', "Vous ___ trop tard pendant les vacances.", 'dormir', 'dormez', 'vous · dormir', "dormir 的 vous 形式是 dormez。"),
    item('fr-020', "Je ___ bien cette ville.", 'connaître', 'connais', 'je · connaître', "connaître 的 je 形式是 connais；第三人称单数才保留 î。"),
    item('fr-021', "Tu ___ un ami devant la bibliothèque.", 'attendre', 'attends', 'tu · attendre', "attendre 的 tu 形式是 attends，词干为 attend-。"),
    item('fr-022', "Elle ___ à la question du professeur.", 'répondre', 'répond', 'elle · répondre', "répondre 的 elle 形式是 répond。"),
    item('fr-023', "Nous ___ nos exercices avant le dîner.", 'finir', 'finissons', 'nous · finir', "finir 的 nous 形式是 finissons，复数词干插入 -iss-。"),
    item('fr-024', "Je ___ une robe pour la soirée.", 'choisir', 'choisis', 'je · choisir', "choisir 的 je 形式是 choisis；单数词干为 chois-。"),
    item('fr-025', "Vous ___ l'examen de grammaire.", 'réussir', 'réussissez', 'vous · réussir', "réussir 的 vous 形式是 réussissez，词干为 réussiss-。"),
    item('fr-026', "Tu ___ français avec ta colocataire.", 'parler', 'parles', 'tu · parler', "parler 的 tu 形式是 parles，第一组动词词尾为 -es。"),
    item('fr-027', "J'___ l'économie à l'université.", 'étudier', 'étudie', 'je · étudier', "étudier 的 je 形式是 étudie，词干 étudi- 加 -e。"),
    item('fr-028', "Nous ___ à la cantine à midi.", 'manger', 'mangeons', 'nous · manger', "manger 的 nous 形式是 mangeons，保留 e 使 g 保持软音 /ʒ/。"),
    item('fr-029', "Ils ___ la nouvelle session en septembre.", 'commencer', 'commencent', 'ils · commencer', "commencer 的 ils 形式是 commencent，词干为 commenc-。"),
    item('fr-030', "Je ___ le thé au café.", 'préférer', 'préfère', 'je · préférer', "préférer 的 je 形式是 préfère，重读音节中 é 变为 è。"),
    item('fr-031', "Tu ___ des livres à la librairie.", 'acheter', 'achètes', 'tu · acheter', "acheter 的 tu 形式是 achètes，词干中 e 变为 è。"),
    item('fr-032', "Vous ___ le résultat dès aujourd'hui.", 'savoir', 'savez', 'vous · savoir', "savoir 的 vous 形式是 savez，词干为 sav-。"),
    item('fr-033', "Les étudiants ___ leurs livres sur la table.", 'mettre', 'mettent', 'ils · mettre', "mettre 的 ils 形式是 mettent，词干为 mett-。"),
    item('fr-034', "Je ___ à la bibliothèque cet après-midi.", 'aller', 'vais', 'je · aller', "aller 的 je 形式是 vais。"),
    item('fr-035', "Nous ___ contents de vous voir.", 'être', 'sommes', 'nous · être', "être 的 nous 形式是 sommes。"),
    item('fr-036', "Tu ___ tes devoirs avant de sortir.", 'finir', 'finis', 'tu · finir', "finir 的 tu 形式是 finis，单数词干为 fin-。"),
    item('fr-037', "Il ___ ses études à Paris.", 'faire', 'fait', 'il · faire', "faire 的 il 形式是 fait。"),
    item('fr-038', "Vous ___ au musée le dimanche.", 'aller', 'allez', 'vous · aller', "aller 的 vous 形式是 allez。"),
    item('fr-039', "Elles ___ leurs billets à la gare.", 'prendre', 'prennent', 'elles · prendre', "prendre 的 elles 形式是 prennent，词干为 prenn-。"),
    item('fr-040', "Je ___ que ce film est intéressant.", 'croire', 'crois', 'je · croire', "croire 的 je 形式是 crois；nous 形式为 croyons。")
  ];

  window.MorpheBanks = {
    en: EN,
    fr: FR
  };
})();
