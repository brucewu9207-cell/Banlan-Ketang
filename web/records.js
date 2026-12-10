(() => {
  const R='学生名单 Roster', C='课堂记录 Class Record', U='Unit Tests 单元测评', P='PBL Projects 项目评分', S='学生报告 Student Report';
  const tabs=[['roster','班级与名单'],['class','课堂记录'],['unit','单元测试 / 期末小测'],['pbl','PBL 项目'],['summary','期末汇总'],['student','学生报告'],['all','全班报告'],['guide','使用说明']];
  const categories=['出勤 /10','参与 /10','听说 /20','认读 /15','书写 /15','PBL 过程 /15','PBL 成果 /15','总分 /100','等级'];
  const reportCopy={
    zh:{student:'学生',title:'学生个人报告',id:'学号',school:'学校',className:'班级',term:'学期',teacher:'教师',categories,summary:'学期评语',empty:'暂无评估数据。',signature:'教师签名',date:'日期'},
    en:{student:'Student',title:'Individual Student Report',id:'Student ID',school:'School',className:'Class',term:'Term',teacher:'Teacher',categories:['Attendance /10','Participation /10','Listening & Speaking /20','Character Recognition /15','Writing /15','PBL Process /15','PBL Outcome /15','Total /100','Grade'],summary:"Teacher’s Summary",empty:'No assessment data recorded yet.',signature:'Teacher’s signature',date:'Date'},
    ar:{student:'الطالب',title:'تقرير الطالب الفردي',id:'رقم الطالب',school:'المدرسة',className:'الصف',term:'الفصل الدراسي',teacher:'المعلم',categories:['الحضور /10','المشاركة /10','الاستماع والتحدث /20','التعرّف على الحروف الصينية /15','الكتابة /15','عملية المشروع /15','نتيجة المشروع /15','المجموع /100','التقدير'],summary:'ملخص المعلم',empty:'لا توجد بيانات تقييم حتى الآن.',signature:'توقيع المعلم',date:'التاريخ'}
  };
  const translations={
    '学期记录':['Overview','نظرة عامة'], '班级':['Class','الصف'], '返回星星榜':['Back to Starboard','العودة إلى لوحة النجوم'],
    '班级与名单':['Class & Roster','الصف وقائمة الطلاب'],'课堂记录':['Class Records','سجلات الحصص'],'单元测试 / 期末小测':['Unit Tests / Final Quiz','اختبارات الوحدات / الاختبار الختامي'],'PBL 项目':['PBL Projects','مشاريع التعلم'],'期末汇总':['Term Summary','ملخص الفصل الدراسي'],'学生报告':['Student Report','تقرير الطالب'],'全班报告':['All Reports','تقارير جميع الطلاب'],'使用说明':['Instructions','التعليمات'],
    '导出草稿':['Export Draft','تصدير المسودة'],'放弃草稿并重读':['Discard Draft & Reload','تجاهل المسودة وإعادة التحميل'],'打印 / 保存 PDF':['Print / Save PDF','طباعة / حفظ PDF'],'保存修改':['Save Changes to Excel','حفظ التعديلات في Excel'],
    '保存 PDF':['Save PDF','حفظ PDF'],'保存':['Save','حفظ'],
    '转入日期':['Join date','تاريخ الانضمام'],'— 不计参与分':['— not counted','— لا يُحتسب'],'在线测试':['Online tests','الاختبارات الإلكترونية'],'学校':['School','المدرسة'],'教师':['Teacher','المعلم'],'学期':['Term','الفصل الدراسي'],'表内班级':['Workbook Class','الصف في الملف'],'创建日期':['Creation Date','تاريخ الإنشاء'],'位置':['No.','الرقم'],'学生姓名':['Student Name','اسم الطالب'],'学号':['Student ID','رقم الطالب'],'备注':['Notes','ملاحظات'],'学生':['Student','الطالب'],'课次':['Lesson','الحصة'],'出勤':['Attendance','الحضور'],'星数 / 警告 / 参与分':['Stars / Warnings / Participation','النجوم / التحذيرات / المشاركة'],'测评':['Assessment','التقييم'],'期末小测':['Final Quiz','الاختبار الختامي'],'期末小测计入平均':['Include Final Quiz in Average','احتساب الاختبار الختامي في المتوسط'],'主题':['Topic','الموضوع'],'项目':['Project','المشروع'],'任务名称':['Task Name','اسم المهمة'],'过程 /15':['Process /15','العملية /15'],'成果 /15':['Outcome /15','النتيجة /15'],
    '留空':['Leave blank','اتركه فارغًا'],'（空位）':['(Empty slot)','(مكان فارغ)'],'Yes':['Yes','نعم'],'No':['No','لا'],'✓ Present':['✓ Present','✓ حاضر'],'❌ Absent':['✖ Absent','✖ غائب'],'✖ Absent':['✖ Absent','✖ غائب'],'⏰ Late':['⏰ Late','⏰ متأخر'],'📝 Makeup':['📝 Makeup','📝 تعويض'],'出勤率：出勤和迟到算出勤，缺勤和未进班算未出勤；缺勤后完成补课任务、在「📝 补课登记」标记后（📝 Makeup）算出勤。未记录课次及N/A（尚未转入）不计入平均。':['Attendance rate: present and late count as attended; absent and outside do not. An absence marked as made up in 📝 Make-up (📝 Makeup) counts as attended. Unrecorded lessons and N/A are excluded.','نسبة الحضور: الحضور والتأخر يُحتسبان حضورًا؛ الغياب وخارج الصف لا. الغياب المعوَّض (📝 Makeup) يُحتسب حضورًا. الحصص غير المسجلة وN/A لا تُحتسب.'],'学生请假一节课: 出勤栏标「✖ Absent」，该课次计未出勤，参与分不计入(人不在无法参与)。完成补课任务后在「📝 补课登记」标记，改为「📝 Makeup」并按出勤计算；参与分仍不计入。':['Missed lesson: mark Absent. It counts as not attended and is excluded from participation. After the make-up task, mark it in 📝 Make-up; it becomes 📝 Makeup and counts as attended. Participation is still excluded.','حصة فائتة: سجّل غائب. لا تُحتسب حضورًا ولا تدخل في المشاركة. بعد إنجاز مهمة التعويض سجّلها في 📝 التعويض فتصبح 📝 Makeup وتُحتسب حضورًا، دون احتساب المشاركة.'],'⬜ N/A 未进班':['🚫 Outside','🚫 خارج الصف'],'🚫 N/A 未进班':['🚫 Outside','🚫 خارج الصف'],'🚫 未进班':['🚫 Outside','🚫 خارج الصف'],'Excellent':['Excellent','ممتاز'],'Normal':['Normal','عادي'],'Poor':['Poor','ضعيف'],
    '我已核对记录归属，确认更换已有记录的学号或清空姓名（原行成绩不会自动清除）':['I have checked record ownership and confirm changing student IDs or clearing names (existing row scores are retained).','راجعت ملكية السجلات وأؤكد تغيير أرقام الطلاب أو مسح الأسماء (تُحفظ درجات الصفوف الحالية).'],
    '撤回移出':['Undo Removal','التراجع عن الإزالة'],'已撤回移出':['Removal undone','تم التراجع عن الإزالة'],'正在撤回移出…':['Undoing removal…','جارٍ التراجع عن الإزالة…'],
    '请先保存或放弃本页未保存的修改，再撤回移出。':['Save or discard unsaved changes on this page before undoing a removal.','احفظ التعديلات غير المحفوظة أو تجاهلها قبل التراجع عن الإزالة.'],
    '该学生及全部记录将按姓名顺序搬回名单原位置，备注中的“已移出”标记会去掉，其余备注保留。':['The student and all records will return to their place in the roster (sorted by name). The "removed" tag will be cleared; other notes are kept.','سيعود الطالب وجميع سجلاته إلى مكانه في القائمة (حسب الاسم). ستُزال علامة الإزالة وتبقى الملاحظات الأخرى.'],
    '找不到该已移出学生，请重新读取。':['Removed student not found. Please reload.','لم يُعثر على الطالب المُزال. أعد التحميل.'],
    '名单中已有相同学号的学生，无法撤回。':['A student with the same ID is already on the roster; cannot undo.','يوجد طالب بنفس الرقم في القائمة؛ لا يمكن التراجع.'],
    '已读取数据。当前无未保存修改。':['Excel loaded. No unsaved changes.','تم تحميل Excel. لا توجد تعديلات غير محفوظة.'],'正在读取数据 并计算报告…':['Loading Excel and calculating reports…','جارٍ تحميل Excel وحساب التقارير…'],'正在保存…':['Saving…','جارٍ الحفظ…'],'当前没有需要保存的修改。':['No changes to save.','لا توجد تعديلات لحفظها.'],'请先录入学生名单。':['Enter the student roster first.','أدخل قائمة الطلاب أولًا.'],
    '草稿对应的 Excel 已改变。请先导出草稿留存，再放弃草稿并重新核对。':['The workbook has changed since this draft. Export the draft before discarding it and reviewing the latest workbook.','تغيّر ملف Excel منذ إنشاء المسودة. صدّر المسودة قبل تجاهلها ومراجعة الملف الحالي.'],
    '放弃本班未保存的草稿，并重新读取 Excel？已保存的 Excel 不受影响。':['Discard this class’s unsaved draft and reload Excel? Saved workbook data will remain.','هل تريد تجاهل المسودة غير المحفوظة لهذا الصف وإعادة تحميل Excel؟ ستبقى البيانات المحفوظة.'],
    '粘贴区域超出当前表格，未写入。':['The pasted range exceeds the table. Nothing was entered.','نطاق اللصق يتجاوز الجدول. لم تُدخل أي بيانات.'],'粘贴分数必须为范围内的整数，未写入。':['Scores must be whole numbers within the allowed range. Nothing was entered.','يجب أن تكون الدرجات أعدادًا صحيحة ضمن النطاق المسموح. لم تُدخل أي بيانات.'],'粘贴内容包含无效选项，未写入。':['The pasted data contains invalid options. Nothing was entered.','تتضمن البيانات الملصقة خيارات غير صالحة. لم تُدخل أي بيانات.'],
    '这里直接读取该课次原记录，可补记或修改。留空与正常出勤不同：整节课完全空白时不会新增一次记录。原表会把后续课次之前的空白课次计入统计。':['Review or edit saved lesson records here. A fully blank lesson adds no record; earlier blank lessons are included once later lessons are recorded.','يمكن مراجعة سجلات الحصة أو تعديلها هنا. لا تُضاف حصة فارغة بالكامل؛ وتُحتسب الحصص السابقة الفارغة عند تسجيل حصص لاحقة.'],
    '听说满分 20，认读和书写各 15；按原表填写整数。未进行的测评留空，0 表示实际得分为零。可从 Excel 复制多行多列，点击第一个输入格粘贴。':['Listening and speaking: 20 points; character recognition and writing: 15 each. Enter whole numbers. Leave unassessed items blank; 0 is an actual score. Paste Excel ranges into the first input cell.','الاستماع والتحدث: 20 درجة؛ والتعرّف على الحروف والكتابة: 15 لكل منهما. أدخل أعدادًا صحيحة واترك ما لم يُقيّم فارغًا؛ والصفر درجة فعلية. الصق نطاق Excel في أول خلية إدخال.'],
    '过程与成果各 15 分。按已填项目平均，未开展的项目留空。支持从 Excel 粘贴多行多列。':['Process and outcome: 15 points each. The average uses completed projects; leave unstarted projects blank. Excel ranges can be pasted.','العملية والنتيجة: 15 درجة لكل منهما. يُحسب المتوسط للمشاريع المسجلة؛ اترك المشاريع غير المنفذة فارغة. يمكن لصق نطاقات Excel.'],
    '依据 Excel 当前已保存输入和原模板公式即时计算；未保存草稿不计入。原 Excel 的公式及格式保持不变。':['Calculated from saved Excel data and template formulas. Unsaved drafts are excluded. Workbook formulas and formatting are preserved.','يُحسب من بيانات Excel المحفوظة وصيغ القالب. لا تُحتسب المسودات غير المحفوظة. تُحفظ صيغ الملف وتنسيقاته.'],
    '使用方法：双击「课堂星星榜.app」。应用与四个 Excel 文件应放在同一个文件夹。':['Open Classroom Starboard. Keep the app and class workbooks in the same folder.','افتح لوحة النجوم. احتفظ بالتطبيق وملفات الصفوف في المجلد نفسه.'],
    '课堂：在星星榜点星星、警告或考勤，下课核对日期和课次后保存。':['Classroom: record stars, warnings and attendance; check the date and lesson before saving.','في الصف: سجّل النجوم والتحذيرات والحضور، ثم تحقق من التاريخ والحصة قبل الحفظ.'],
    '学期记录：班级与名单、课堂记录、单元测试、期末小测和 PBL 都可以在这里录入；点击「保存修改」写回原文件。':['Overview: edit rosters, lesson records, assessments and PBL here. Select Save Changes to Excel to update the workbook.','نظرة عامة: عدّل القوائم وسجلات الحصص والتقييمات والمشاريع هنا. اختر حفظ التعديلات في Excel لتحديث الملف.'],
    '汇总与报告：按原表公式计算已保存的数据。网页打印版与 Excel 打印版排版不同，原 Excel 文件格式不变。':['Summaries and reports use saved data and workbook formulas. Web and Excel print layouts differ; workbook formatting is preserved.','تستخدم الملخصات والتقارير البيانات المحفوظة وصيغ الملف. يختلف تخطيط طباعة الويب عن Excel، ويُحفظ تنسيق الملف.'],
    '未保存修改：切换页面时保留本机草稿；分数更新以「保存修改」成功为准。保存前先关闭对应 Excel。':['Unsaved changes stay in a local draft when switching tabs. Scores update after saving to Excel. Close the workbook in Excel before saving.','تُحفظ التعديلات محليًا كمسودة عند تبديل الصفحات. تتحدث الدرجات بعد الحفظ. أغلق الملف في Excel قبل الحفظ.'],
    '历史文件：只保存开发修改时替换下来的程序旧版本。日常保存学生记录不会新增历史 Excel。':['History stores previous app versions. Daily student-record saves do not create historical workbooks.','يحتفظ مجلد السجل بإصدارات التطبيق السابقة. لا ينشئ الحفظ اليومي لسجلات الطلاب ملفات Excel تاريخية.'],
    '旧版浏览器里尚未提交的星星、警告不会自动进入应用窗口；已写入成绩表 的数据会直接读取。':['Unsaved stars and warnings in other browser sessions are not imported automatically. Saved Excel data is loaded directly.','لا تُستورد النجوم والتحذيرات غير المحفوظة من جلسات المتصفح الأخرى تلقائيًا. تُحمّل بيانات Excel المحفوظة مباشرة.'],
    '以下为原 Excel 模板使用说明：':['Original workbook instructions','تعليمات ملف Excel الأصلي']
  };
  Object.assign(translations,{
    '文件正在变化，请重新读取。':['The file is changing. Reload it.','يتغير الملف. أعد تحميله.'],
    '未知班级':['Unknown class.','صف غير معروف.'],
    'Excel 已被其他页面或程序修改。请保留草稿并重新读取最新文件后核对。':['Excel was changed elsewhere. Keep your draft and reload the latest workbook to review.','عُدّل Excel في مكان آخر. احتفظ بمسودتك وأعد تحميل أحدث ملف لمراجعته.'],
    '新计分规则尚未写入成绩表，请先关闭工作簿并完成规则升级。草稿仍保留。':['The workbook needs the scoring-rule update. Close it in Excel before upgrading. Your draft is retained.','يحتاج الملف إلى تحديث قواعد الدرجات. أغلقه في Excel قبل التحديث. تبقى المسودة محفوظة.'],
    '修改数量无效':['Invalid number of edits.','عدد تعديلات غير صالح.'],
    '禁止修改模板公式或非录入区域':['Template formulas and non-input cells cannot be edited.','لا يمكن تعديل صيغ القالب أو الخلايا غير المخصصة للإدخال.'],
    '听 /10':['Listening /10','الاستماع /10'],'说 /10':['Speaking /10','التحدث /10'],'待补听':['Listening pending','الاستماع معلّق'],'待补说':['Speaking pending','التحدث معلّق'],
    '听、说各 10 分，认读和书写各 15 分；填写整数。听说 /20 由听 + 说自动合计并写入成绩表，只填一项时合计暂留空。未进行的测评留空，0 表示实际得分为零。可从 Excel 复制「听 说 认读 书写」多行多列，点击第一个输入格粘贴。':['Listening and speaking: 10 points each; character recognition and writing: 15 each. Enter whole numbers. Listening/Speaking /20 is the automatic sum saved to Excel, and stays blank until both parts are entered. Leave unassessed items blank; 0 is an actual score. Paste Excel ranges (listening, speaking, recognition, writing) into the first input cell.','الاستماع والتحدث: 10 درجات لكل منهما؛ والتعرّف على الحروف والكتابة: 15 لكل منهما. أدخل أعدادًا صحيحة. يُحسب مجموع الاستماع والتحدث /20 تلقائيًا ويُحفظ، ويبقى فارغًا حتى إدخال الجزأين. اترك ما لم يُقيّم فارغًا؛ والصفر درجة فعلية. الصق نطاق Excel (الاستماع، التحدث، التعرّف، الكتابة) في أول خلية إدخال.'],
    '听、说需要填写 0–10 的整数，未测评请留空':['Listening and speaking: enter a whole number from 0 to 10; leave unassessed items blank.','الاستماع والتحدث: أدخل عددًا صحيحًا من 0 إلى 10؛ اترك ما لم يُقيّم فارغًا.'],
    '在线测试':['Online Tests','الاختبارات الإلكترونية'],'在线测试单独保存在「在线测试」文件夹，不影响成绩表。':['Online tests are saved separately in the 在线测试 folder and do not change Excel.','تُحفظ الاختبارات الإلكترونية بشكل منفصل ولا تغيّر ملف Excel.'],'在线测试有未保存的修改，确定离开吗？':['The online test has unsaved changes. Leave anyway?','يحتوي الاختبار الإلكتروني على تغييرات غير محفوظة. هل تريد المغادرة؟'],
    '说 = 参与分（只填空格）':['Speaking = Participation (empty only)','التحدث = المشاركة (الفارغ فقط)'],'说 = 参与分（全部覆盖）':['Speaking = Participation (replace all)','التحدث = المشاركة (استبدال الكل)'],'点击展开选项':['Click for options','انقر لعرض الخيارات'],
    '范围':['Scope','النطاق'],'本班':['This class','هذا الصف'],'全年级':['Whole grade','الصف الدراسي كاملًا'],'班级平均':['Class average','متوسط الصف'],'人':['students','طلاب'],'年级平均':['grade average','متوسط المرحلة'],'班级':['Class','الصف'],'人数':['Students','عدد الطلاب'],'重新读取':['Reload','إعادة التحميل'],'正在读取同年级各班的数据…':['Loading all classes in this grade…','جارٍ تحميل جميع صفوف هذه المرحلة…'],
    '总分不及格（低于 50）':['Total fail (below 50)','المجموع راسب (أقل من 50)'],'总分低于 60（50–59.9）':['Total below 60 (50–59.9)','المجموع أقل من 60 (50–59.9)'],'平均分包含所有学生，空白按 0 计，所以各单项平均相加等于总分平均。':['Averages include every student with blanks counted as 0, so the item averages add up to the total average.','تشمل المتوسطات جميع الطلاب وتُحسب الخانات الفارغة صفرًا، لذا مجموع متوسطات البنود يساوي متوسط المجموع.'],
    '单项按满分的百分比判断；总分平均包含所有学生（成绩不全的照实计入），单项平均只算有成绩的学生。':['Items use the percentage of their maximum. The total average includes every student (incomplete scores as they are); item averages count only students with a score.','تُقيَّم البنود بنسبة من الدرجة القصوى. يشمل متوسط المجموع جميع الطلاب (الدرجات غير المكتملة كما هي)، ومتوسط البنود يحسب الطلاب الذين لديهم درجة فقط.'],
    '重复的单元格修改':['Duplicate cell edits.','تعديلات مكررة للخلية.'],
    '参与记录需要有效星数。':['Enter a valid star count.','أدخل عدد نجوم صالحًا.'],
    '文字内容无效或过长':['Text is invalid or too long.','النص غير صالح أو طويل جدًا.'],
    '禁止覆盖公式':['Formulas cannot be overwritten.','لا يمكن استبدال الصيغ.'],
    '学生学号重复，请核对名单':['Duplicate student IDs. Check the roster.','أرقام الطلاب مكررة. راجع القائمة.'],
    '报告学生不在名单中':['The report student is not in the roster.','طالب التقرير غير موجود في القائمة.'],
    '请刷新页面重新连接。':['Reload the page to reconnect.','أعد تحميل الصفحة للاتصال مجددًا.'],
    '阿联酋中文课程 课堂记录与成绩跟踪表':['UAE Chinese Curriculum — Class Record & Grade Tracker','المنهج الصيني في الإمارات — سجل الحصص والدرجات'],
    'UAE Chinese Curriculum - Class Record & Grade Tracker  |  AY 2026-2027':['UAE Chinese Curriculum — Class Record & Grade Tracker | AY 2026–2027','المنهج الصيني في الإمارات — سجل الحصص والدرجات | العام الدراسي 2026–2027'],
    '【工作流程 Workflow】':['Workflow','سير العمل'],
    '学期开始: 在「学生名单」填学校/教师/班级/学期/创建日期 + 录入学生(只填一次)':['Start of term: enter school, teacher, class, term, creation date and students in the roster once.','بداية الفصل: أدخل المدرسة والمعلم والصف والفصل وتاريخ الإنشاء والطلاب في القائمة مرة واحدة.'],
    '每节课(2-3分钟): 在「课堂记录」找到本节课列(W3 L1=第3周第1节), 下拉勾选异常学生':['Each lesson (2–3 minutes): find its column in Class Records (W3 L1 = week 3, lesson 1) and select exceptions.','كل حصة (2–3 دقائق): حدد عمود الحصة في السجل (W3 L1 = الأسبوع 3، الحصة 1) وسجّل الحالات الاستثنائية.'],
    '参与：无星无警告5分；有星无警告5+星数（最高10分）；无星有警告3分；有星有警告4分。':['Participation: no stars or warnings = 5; stars only = 5 + stars (maximum 10); warnings only = 3; both = 4.','المشاركة: دون نجوم أو تحذيرات = 5؛ نجوم فقط = 5 + عدد النجوم (بحد أقصى 10)؛ تحذيرات فقط = 3؛ كلاهما = 4.'],
    '备注: 记录具体事件作为证据(可选但建议)':['Notes: record specific incidents as evidence (optional but recommended).','الملاحظات: سجّل الوقائع المحددة كأدلة (اختياري ومستحسن).'],
    '每Unit末: 在「Unit Tests」填单元测评(听说/认读/书写), 在「PBL Projects」填项目分':['End of each unit: enter listening/speaking, recognition and writing scores in Unit Tests, and project scores in PBL Projects.','نهاية كل وحدة: أدخل درجات الاستماع والتحدث والتعرّف على الحروف والكتابة في اختبارات الوحدات، ودرجات المشاريع في صفحة المشاريع.'],
    '学期末: 「期末汇总」自动算总分等级; 「学生报告」选学生姓名打印个人报告':['End of term: Term Summary calculates totals and grades. Select a student in Student Report to print.','نهاية الفصل: يحسب الملخص المجموع والتقدير تلقائيًا. اختر الطالب في تقرير الطالب للطباعة.'],
    '【评分构成 Scoring】':['Score Components','مكونات الدرجات'],
    'Attendance 出勤(10) = 出勤率×10 | Participation 参与(10) = 课堂表现平均':['Attendance /10 = attendance rate × 10. Participation /10 = average classroom performance.','الحضور /10 = معدل الحضور × 10. المشاركة /10 = متوسط الأداء الصفي.'],
    '听说(20)/认读(15)/书写(15) = 已填测评的平均——做几次算几次, 空白不计入 (最多4次, 可含期末小测)':['Listening/speaking /20, recognition /15 and writing /15 use the average of recorded assessments; blanks are excluded (up to four unit tests, with an optional final quiz).','تُحسب درجات الاستماع والتحدث /20 والتعرّف على الحروف /15 والكتابة /15 من متوسط التقييمات المسجلة؛ تُستبعد الخانات الفارغة (حتى أربعة اختبارات وحدات، مع اختبار ختامي اختياري).'],
    'PBL过程(15)/成果(15) = 已填项目的平均——做几次算几次, 空白不计入 (4栏为预留上限)  |  总分100 → 等级按 MOE 16档 (A+≥97 … E-≥50 F<50), 表内等级仅供参考, 上报以分数为准':['PBL process /15 and outcome /15 average recorded projects; blanks are excluded (four project slots). Total /100; template grades use 16 bands (A+ ≥97 … E− ≥50, F <50). Grades are for reference; report numeric scores.','تُحسب العملية /15 والنتيجة /15 من متوسط المشاريع المسجلة، دون الخانات الفارغة (أربعة مشاريع). المجموع /100؛ يستخدم القالب 16 تقديرًا (A+ ≥97 … E− ≥50، F <50). التقديرات مرجعية؛ تُعتمد الدرجات الرقمية عند الإبلاغ.'],
    '【评分标准 Rubrics】':['Assessment Rubrics','معايير التقييم'],
    '出勤 Attendance (10):':['Attendance (10):','الحضور (10):'],
    '按出勤率自动计算; 不标记=出勤, ✓出勤和📝迟到都算出勤, ✖缺勤不算; 标🚫未进班的课次完全不计入(用于中途转入)':['Calculated from attendance rate. Unmarked means present; present and late count as attended. Absent does not. Outside lessons are excluded entirely (for midterm transfers).','يُحسب من معدل الحضور. عدم وضع علامة يعني الحضور؛ ويُحتسب الحاضر والمتأخر، ولا يُحتسب الغائب. تُستبعد حصص خارج الصف بالكامل للطلاب المنتقلين أثناء الفصل.'],
    '参与 Participation (10):':['Participation (10):','المشاركة (10):'],
    'Normal=5分；Excellent>5分；Poor<5分。星数、警告次数独立完整记录，不抵消、不封顶；参与栏显示星数，警告次数及内容保存于备注。':['Normal = 5; Excellent >5; Poor <5. Stars and warnings are recorded separately without cancellation or count limits. Stars appear in participation; warning counts and details are stored in notes.','عادي = 5؛ ممتاز >5؛ ضعيف <5. تُسجل النجوم والتحذيرات مستقلة دون إلغاء أو حد للعدد. تظهر النجوم في المشاركة، وتُحفظ التحذيرات وتفاصيلها في الملاحظات.'],
    '听说 Listening & Speaking (20):':['Listening & Speaking (20):','الاستماع والتحدث (20):'],
    '17-20: 听懂课堂指令, 发音清晰能回答  |  13-16: 提示下能听懂关键词并说出短语  |  0-12: 理解表达有限':['17–20: understands instructions, speaks clearly and answers. 13–16: understands key words and uses phrases with prompts. 0–12: limited comprehension and expression.','17–20: يفهم التعليمات وينطق بوضوح ويجيب. 13–16: يفهم الكلمات الأساسية ويستخدم عبارات بمساعدة. 0–12: فهم وتعبير محدودان.'],
    '认读 Reading (15):':['Character Recognition (15):','التعرّف على الحروف الصينية (15):'],
    '13-15: 认读≥80%已学字词, 能朗读句子  |  10-12: 认读50-79%  |  0-9: 认读<50%':['13–15: recognizes ≥80% of taught words and reads sentences. 10–12: recognizes 50–79%. 0–9: recognizes <50%.','13–15: يتعرّف على ≥80% من الكلمات المدروسة ويقرأ الجمل. 10–12: يتعرّف على 50–79%. 0–9: أقل من 50%.'],
    '书写 Writing (15):':['Writing (15):','الكتابة (15):'],
    '13-15: 笔顺正确书写整洁  |  10-12: 字形可辨偶有错误  |  0-9: 笔顺错误多书写困难':['13–15: correct stroke order and neat writing. 10–12: legible characters with occasional errors. 0–9: frequent stroke-order errors and writing difficulty.','13–15: ترتيب صحيح للخطوط وكتابة مرتبة. 10–12: حروف مقروءة مع أخطاء عرضية. 0–9: أخطاء كثيرة وصعوبة في الكتابة.'],
    'PBL过程 Process (15):':['PBL Process (15):','عملية المشروع (15):'],
    '13-15: 积极贡献协作, 尝试用中文  |  10-12: 完成分配任务能配合  |  0-9: 参与很少':['13–15: contributes, collaborates and tries Chinese. 10–12: completes assigned tasks and cooperates. 0–9: little participation.','13–15: يساهم ويتعاون ويحاول استخدام الصينية. 10–12: ينجز المهام ويتعاون. 0–9: مشاركة قليلة.'],
    'PBL成果 Outcome (15):':['PBL Outcome (15):','نتيجة المشروع (15):'],
    '13-15: 作品用心, 使用目标语言  |  10-12: 完成且达基本要求  |  0-9: 未完成或不达标':['13–15: thoughtful work using target language. 10–12: completed and meets basic requirements. 0–9: incomplete or below requirements.','13–15: عمل متقن يستخدم اللغة المستهدفة. 10–12: مكتمل ويلبي المتطلبات الأساسية. 0–9: غير مكتمل أو لا يلبي المتطلبات.'],
    '【颜色规则 Colors】':['Color Key','دلالات الألوان'],
    '🔓 浅黄/粉色 = 老师填写区   🔒 浅蓝色 = 自动计算(锁定, 保证公正)':['🔓 Light yellow/pink: teacher input. 🔒 Light blue: calculated and locked.','🔓 الأصفر الفاتح/الوردي: إدخال المعلم. 🔒 الأزرق الفاتح: حساب تلقائي ومقفل.'],
    '【删除学生 Removing a Student】':['Removing a Student','حذف طالب'],
    '在「学生名单」删除姓名后: 所有自动统计立即清空':['Clearing a roster name clears that student’s automatic summaries.','مسح اسم الطالب من القائمة يمسح ملخصاته التلقائية.'],
    '但老师手动勾选的出勤/参与记录不会自动消失, 会变成红色高亮提示':['Manually entered attendance and participation remain and are highlighted red.','تبقى سجلات الحضور والمشاركة المدخلة يدويًا وتظهر باللون الأحمر.'],
    '→ 看到红色单元格 = 孤儿数据, 请选中后按Delete键清除':['Red cells indicate records without a student; select them and press Delete to clear.','تشير الخلايا الحمراء إلى سجلات بلا طالب؛ حددها واضغط Delete لمسحها.'],
    '【导出PDF报告 Export PDF】':['Export PDF Reports','تصدير تقارير PDF'],
    '单个学生报告:':['Individual report:','تقرير فردي:'],
    '1. 打开「学生报告」, 在顶部下拉框选择学生':['1. Open Student Report and select the student.','1. افتح تقرير الطالب واختر الطالب.'],
    '2. 文件 → 导出 → 创建PDF/XPS → 保存 (或: 文件 → 打印 → 打印机选 Microsoft Print to PDF)':['2. In Excel: File → Export → Create PDF/XPS → Save, or print using Microsoft Print to PDF.','2. في Excel: ملف ← تصدير ← إنشاء PDF/XPS ← حفظ، أو اطبع باستخدام Microsoft Print to PDF.'],
    '3. 自动输出一页A4报告(含分数+评语+签名行)':['3. Export one A4 page with scores, comments and signature lines.','3. صدّر صفحة A4 تحتوي على الدرجات والتعليقات وخطوط التوقيع.'],
    'Mac用户: 文件 → 打印 → 左下角PDF → 存储为PDF':['Mac: File → Print → PDF → Save as PDF.','على Mac: ملف ← طباعة ← PDF ← حفظ بتنسيق PDF.'],
    '全班批量导出:':['Export the whole class:','تصدير الصف بالكامل:'],
    '1. 打开「全班报告」sheet (每个学生自动占一页, 已设好分页)':['1. Open the All Reports sheet (one page per student; page breaks are preset).','1. افتح ورقة تقارير جميع الطلاب (صفحة لكل طالب، مع فواصل صفحات محددة).'],
    '2. 文件 → 导出 → 创建PDF/XPS → 一次得到全班报告册(每生一页)':['2. File → Export → Create PDF/XPS to export the class report booklet.','2. ملف ← تصدير ← إنشاء PDF/XPS لتصدير كتيب تقارير الصف.'],
    '3. 班级不足40人时, 多余空白页可在打印时指定页码范围跳过':['3. For classes below 40 students, choose a page range to skip blank pages.','3. للصفوف التي تقل عن 40 طالبًا، حدد نطاق الصفحات لتجاوز الصفحات الفارغة.'],
    '【常见问题 FAQ】':['Frequently Asked Questions','الأسئلة الشائعة'],
    '学生中途转入: 名单空行加入, 之前课次的出勤栏标「🚫 未进班」, 那些课次不计入出勤率和参与分':['Midterm transfer: add the student to an empty row and mark earlier lessons Outside to exclude them from attendance and participation.','طالب منتقل أثناء الفصل: أضفه إلى صف فارغ وحدد الحصص السابقة خارج الصف لاستبعادها من الحضور والمشاركة.'],
    '学生请假一节课: 出勤栏标「❌ Absent」, 该课次不计出勤, 参与分也不计入(人不在无法参与)':['For a missed lesson, mark Absent. It does not count as attendance and is excluded from participation.','عند الغياب عن حصة، حدد غائب. لا تُحتسب الحصة حضورًا وتُستبعد من المشاركة.'],
    '听说(20)/认读(15)/书写(15) = 各项取已填测评中的最高分——Unit 1–4 和期末小测分别比较, 空白不计入':['Listening/speaking /20, recognition /15 and writing /15 each take the highest recorded score across Units 1–4 and the final quiz; blanks are not counted.','الاستماع والتحدث /20 والتعرّف /15 والكتابة /15: تُؤخذ أعلى درجة مسجّلة في كل مهارة من الوحدات 1–4 والاختبار الختامي؛ الخانات الفارغة لا تُحتسب.'],
    '期末小测: 和 Unit 1–4 一起参与「各项取最高」, 不用另外设置':['Final quiz: counted together with Units 1–4 under "highest score per item"; no setting needed.','الاختبار الختامي: يُحتسب مع الوحدات 1–4 ضمن قاعدة «أعلى درجة لكل مهارة»؛ لا حاجة لأي إعداد.'],
    '期末小测: 在「Unit Tests」左上角选Yes, 期末小测分数即参与平均':['Final quiz: select Yes in Unit Tests to include it in the average.','الاختبار الختامي: اختر نعم في اختبارات الوحدات لاحتسابه في المتوسط.'],
    '一个老师多个班: 每班一个文件, 文件名加班级编号':['Multiple classes: use one workbook per class with its class name in the filename.','للصفوف المتعددة: استخدم ملفًا لكل صف يتضمن اسمه في اسم الملف.'],
    '修改锁定区: 审阅 → 撤销工作表保护(无密码)':['To edit locked cells in Excel: Review → Unprotect Sheet (no password).','لتعديل الخلايا المقفلة في Excel: مراجعة ← إلغاء حماية الورقة (دون كلمة مرور).']
  });
  function tr(text){
    if(typeof text!=='string')return text;
    const language=reportLanguage();if(language==='zh')return text;
    const trimmed=text.trim(),pair=translations[trimmed],index=language==='en'?0:1;
    if(pair)return text.replace(trimmed,pair[index]);
    const category=categories.indexOf(trimmed);if(category>=0)return reportCopy[language].categories[category];
    let m;
    if((m=trimmed.match(/^(.+) 需要填写 0–(\d+) 的整数，未测评请留空$/)))return language==='en'?`${m[1]}: enter a whole number from 0 to ${m[2]}; leave unassessed items blank.`:`${m[1]}: أدخل عددًا صحيحًا من 0 إلى ${m[2]}؛ اترك ما لم يُقيّم فارغًا.`;
    if((m=trimmed.match(/^(.+) 选项无效$/)))return language==='en'?`${m[1]}: invalid option.`:`${m[1]}: خيار غير صالح.`;
    if((m=trimmed.match(/^名单第 (\d+) 行缺少学号$/)))return language==='en'?`Roster row ${m[1]} is missing a student ID.`:`رقم الطالب مفقود في الصف ${m[1]} من القائمة.`;
    if((m=trimmed.match(/^第 (.+) 行已有成绩；更换学号或清空姓名会改变记录归属。请勾选名单变更确认。$/)))return language==='en'?`Rows ${m[1]} have scores. Changing IDs or clearing names changes record ownership. Check the roster-change confirmation.`:`تحتوي الصفوف ${m[1]} على درجات. تغيير الأرقام أو مسح الأسماء يغير ملكية السجلات. حدد تأكيد تغيير القائمة.`;
    if((m=trimmed.match(/^第 (\d+) 周 · 第 (\d+) 节( ✓)?$/)))return (language==='en'?`Week ${m[1]} · Lesson ${m[2]}`:`الأسبوع ${m[1]} · الحصة ${m[2]}`)+(m[3]||'');
    if((m=trimmed.match(/^(Term|Unit|PBL) (\d+)$/)))return language==='en'?trimmed:`${{Term:'الفصل الدراسي',Unit:'الوحدة',PBL:'المشروع'}[m[1]]} ${m[2]}`;
    if((m=trimmed.match(/^有 (\d+) 格未保存；草稿已保存在本机。$/)))return language==='en'?`${m[1]} unsaved cells. Draft saved locally.`:`${m[1]} خلايا غير محفوظة. حُفظت المسودة محليًا.`;
    if((m=trimmed.match(/^已保存 (\d+) 格到 (.+)；页面汇总和报告已更新。$/)))return language==='en'?`Saved ${m[1]} cells to ${m[2]}. Summaries and reports updated.`:`حُفظت ${m[1]} خلايا في ${m[2]}. حُدثت الملخصات والتقارير.`;
    if((m=trimmed.match(/^对应文件：(.+?)。表内班级/)))return language==='en'?`Workbook: ${m[1]}. Edit and save the class label to correct it. Use empty slots to add students; existing records stay with their rows (40 slots).`:`الملف: ${m[1]}. عدّل اسم الصف واحفظه لتصحيحه. استخدم الأماكن الفارغة لإضافة الطلاب؛ تبقى السجلات مع صفوفها (40 مكانًا).`;
    return text;
  }
  function localizeShell(){
    if(!app)return;
    app.querySelectorAll('#recordsLang [data-language]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.language===reportLanguage())));
    app.lang=reportLanguage();app.dir='ltr';  // ★ 阿语也保持从左到右的布局，位置不变
    app.querySelector('h1').textContent=tr('学期记录');
    for(const [id,text] of [['recordsClose','返回星星榜'],['recordsPrint','保存 PDF'],['recordsSave','保存']])find(id).textContent=tr(text);
    tabs.forEach(([id,title])=>{const button=app.querySelector(`[data-tab="${id}"]`);if(button){button.textContent=tr(title);button.title=tr(title);}});
  }
  let app,book,selected='roster',lesson=0,unit=0,project=0,reportRow=null,changes={},busy=false,blocked=false;
  // ★ 期末汇总平均分：本班 / 全年级；不及格（<50%）红色、低于 60% 橙色
  let summaryScope='class',gradeBooks=null,gradeLoading=false;
  const SUM_MAX=[10,10,20,15,15,15,15,100];
  const GRADE_STEPS=[[50,'F'],[53,'E-'],[57,'E'],[60,'E+'],[63,'D-'],[67,'D'],[70,'D+'],[73,'C-'],[77,'C'],[80,'C+'],[83,'B-'],[87,'B'],[90,'B+'],[93,'A-'],[97,'A'],[Infinity,'A+']];
  const gradeOf=x=>typeof x==='number'?GRADE_STEPS.find(([c])=>x<c)[1]:'';
  const num=v=>typeof v==='number'&&isFinite(v);
  const r1=v=>num(v)?Math.round(v*10)/10:'';
  const yearOf=name=>{const m=String(name||'').match(/^\s*(\d+)/);return m?m[1]:'其他';};
  function averages(list){
    const up=v=>num(v)?Math.ceil(Math.round(v*10)/10):'';  // ★ 进一法：平均分也取整数
    const items=SUM_MAX.slice(0,7).map((_,i)=>{const v=list.map(s=>num(s.values?.[i])?s.values[i]:0);return v.length?up(v.reduce((a,b)=>a+b,0)/v.length):'';});  // 空白当 0，所有学生都算
    const totals=list.map(s=>num(s.values?.[7])?s.values[7]:0);  // 总分：所有学生都算，成绩不全的照实计入
    const total=totals.length?up(totals.reduce((a,b)=>a+b,0)/totals.length):'';
    return [...items,total,gradeOf(total)];
  }
  function markScores(tr,values,offset){
    const cells=[...tr.cells].slice(offset);
    values.forEach((v,i)=>{const td=cells[i];if(!td)return;
      if(i===7&&num(v)){const pct=v/SUM_MAX[i];td.classList.toggle('score-fail',pct<0.5);td.classList.toggle('score-low',pct>=0.5&&pct<0.6);}});
    // ★ 名字（或班级名）按总分着色，与总分格同色
    const total=values[7],name=tr.cells[0];if(name&&num(total)){const pct=total/100;name.classList.toggle('score-fail',pct<0.5);name.classList.toggle('score-low',pct>=0.5&&pct<0.6);}
  }
  // ★ 补课登记：期末汇总「出勤 /10 ▾」表头菜单
  let showAbsences=false,absenceMap=null,absenceClass=null;
  async function loadAbsences(){
    const r=await fetch('/api/absences?class='+encodeURIComponent(book.class),{headers:{'X-Classroom-Token':window.classroomConnection.token}});const res=await r.json();if(!r.ok)throw Error(res.error);
    const map=new Map();for(const x of res.absences){const k=String(x.id);if(!map.has(k))map.set(k,{pending:0,done:0});map.get(k)[x.makeup?'done':'pending']++;}
    absenceMap=map;absenceClass=book.class;
  }
  // ★ 期末汇总：总分、等级两列移到名字旁边（只改显示顺序，数据顺序不变）
  // ★ 名字 / 总分 / 等级：单独框出来，等级做成彩色标签，方便核对
  function keyCols(body,offset){const t=body.closest('table');t.classList.add('key-table');
    [...t.rows].forEach(r=>{if(r.cells.length<offset+2)return;const name=r.cells[0],tot=r.cells[offset],grd=r.cells[offset+1];
      [name,tot,grd].forEach(c=>c.classList.add('key-col'));name.classList.add('key-name');tot.classList.add('key-total');grd.classList.add('key-grade');
      if(grd.tagName==='TD'){const g=grd.textContent.trim();if(/^[A-F]/.test(g)){grd.textContent='';grd.append(el('span',g,'grade-pill grade-'+g[0].toLowerCase()));}}});}
  function totalFirst(body,offset){const t=body.closest('table');[...t.rows].forEach(r=>{if(r.cells.length<offset+9)return;const tot=r.cells[offset+7],grd=r.cells[offset+8],ref=r.cells[offset];r.insertBefore(tot,ref);r.insertBefore(grd,ref);});}
  // ★ 期末汇总：双击（或按空格）单元格 → 弹出该学生这一项的明细，改完「保存并更新汇总」
  const DETAIL_TITLE=['出勤 /10','参与 /10','听说 /20','认读 /15','书写 /15','PBL 过程 /15','PBL 成果 /15'];
  function closeDetail(){document.querySelector('.summary-detail-back')?.remove();}
  function openDetail(s,item){
    if(viewTerm){status('已存档的学期只能查看，不能修改。');return;}
    if(!(item>=0&&item<=6)){status('总分和等级由各单项自动合计，请双击单项分数修改。');return;}
    closeDetail();
    const back=el('div',undefined,'summary-detail-back'),box=el('div',undefined,'summary-detail');back.append(box);
    const head=el('div',undefined,'summary-detail-head');head.append(el('h3',`${studentLabel(s)} · ${tr(DETAIL_TITLE[item])}`));
    const x=el('button','✕');x.type='button';x.onclick=closeDetail;head.append(x);box.append(head);
    const wrap=el('div',undefined,'summary-detail-body');box.append(wrap);
    const t=el('table',undefined,'records-table'),thead=el('thead'),htr=el('tr'),body=el('tbody');t.append(thead,body);thead.append(htr);wrap.append(t);
    const heads=h=>h.forEach(x=>htr.append(el('th',x)));
    const line=(label,cells)=>{const r=el('tr');r.append(el('td',label,'student-name'));cells.forEach(c=>{const td=el('td');td.append(c);r.append(td);});body.append(r);};
    const units=['Unit 1','Unit 2','Unit 3','Unit 4','期末小测'];
    let hint='';
    if(item<=1){
      heads(['课次','出勤','星数 / 警告 / 参与分']);
      for(let i=0;i<EXCEL_LESSONS_JS;i++){const base=5+i*3,r=s.row-2;line(`第 ${Math.floor(i/2)+1} 周 · 第 ${i%2+1} 节`,[field(C,col(base)+r,true),field(C,col(base+1)+r,true)]);}
      body.addEventListener('change',e=>{if(e.target.tagName==='SELECT')e.target.closest('tr')?.querySelectorAll('div').forEach(d=>d._paint?.());});
      hint='参与分只统计出勤和迟到的课次；缺勤、outside 只影响出勤，N/A 和未录入的课次不计入。';
    }else if(item===2){
      heads(['测评','听 /10','说 /10','听说 /20']);
      units.forEach((u,i)=>line(u,[lsField(i,s,'listen'),lsField(i,s,'speak'),lsTotal(i,s)]));
      hint='听说 = Unit 1–4 和期末小测中的最高分；未进行的留空。';
    }else if(item<=4){
      heads(['测评',DETAIL_TITLE[item]]);
      units.forEach((u,i)=>line(u,[field(U,col(3+i*3+(item-2))+s.row)]));
      hint='取 Unit 1–4 和期末小测中的最高分；未进行的留空。';
    }else{
      heads(['项目',DETAIL_TITLE[item]]);
      ['PBL 1','PBL 2','PBL 3','PBL 4'].forEach((u,i)=>line(u,[field(P,col(3+i*2+(item-5))+(s.row-1))]));
      hint='按已填项目平均；未开展的项目留空。';
    }
    box.append(el('p',hint,'records-note'));
    const foot=el('div',undefined,'summary-detail-foot'),ok=el('button','保存并更新汇总','primary'),cancel=el('button','关闭');ok.type=cancel.type='button';
    cancel.onclick=closeDetail;
    ok.onclick=async()=>{const bad=box.querySelector('input:invalid');if(bad){bad.reportValidity();return;}closeDetail();await saveChanges();};
    foot.append(cancel,ok);box.append(foot);
    back.addEventListener('mousedown',e=>{if(e.target===back)closeDetail();});
    back.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();closeDetail();find('recordsContent').querySelector('.summary-cellnav')?.focus();}});
    app.append(back);
    (box.querySelector('input,select')||ok).focus();box.querySelector('input')?.select?.();
  }
  // ★ 期末汇总：点选单元格后用 ↑↓←→ 移动定位，整行高亮；⌘C 复制当前格（方便对照录入学校系统）
  let navPos=null;const EXCEL_LESSONS_JS=22;
  function cellNav(body,onOpen){
    const t=body.closest('table');t.classList.add('summary-cellnav');t.tabIndex=0;
    const rows=()=>[...body.rows];
    const paint=()=>{t.querySelectorAll('.nav-cell,.nav-row').forEach(x=>x.classList.remove('nav-cell','nav-row'));if(!navPos)return;
      const r=rows()[navPos.r];if(!r)return;r.classList.add('nav-row');const c=r.cells[Math.min(navPos.c,r.cells.length-1)];if(c){c.classList.add('nav-cell');c.scrollIntoView({block:'nearest',inline:'nearest'});}};
    t.addEventListener('mousedown',e=>{const td=e.target.closest('tbody td');if(!td||e.target.closest('.records-th-pop'))return;navPos={r:rows().indexOf(td.parentElement),c:td.cellIndex};paint();setTimeout(()=>{if(!document.querySelector('.summary-detail-back'))t.focus({preventScroll:true});},0);});
    t.addEventListener('keydown',e=>{if(!navPos||e.altKey||e.ctrlKey||e.metaKey)return;const n=rows().length,m=rows()[navPos.r]?.cells.length||1;
      const d={ArrowUp:[-1,0],ArrowDown:[1,0],Enter:[1,0],ArrowLeft:[0,-1],ArrowRight:[0,1]}[e.key];
      if(e.key==='Escape'){navPos=null;paint();return;}
      if((e.key===' '||e.key==='F2')&&onOpen){e.preventDefault();onOpen(navPos.r,navPos.c);return;}
      if(!d)return;e.preventDefault();
      navPos={r:Math.max(0,Math.min(n-1,navPos.r+d[0])),c:Math.max(0,Math.min(m-1,navPos.c+d[1]))};paint();});
    if(onOpen)t.addEventListener('dblclick',e=>{const td=e.target.closest('tbody td');if(td)onOpen(rows().indexOf(td.parentElement),td.cellIndex);});
    t.addEventListener('copy',e=>{const c=t.querySelector('.nav-cell');if(!c||String(window.getSelection())!=='')return;
      const clone=c.cloneNode(true);clone.querySelectorAll('.records-abs-tag,.mark-btn').forEach(x=>x.remove());let text=clone.textContent.trim();if(c.cellIndex===0)text=text.replace(/^\d+\.\s*/,'');
      e.clipboardData.setData('text/plain',text);e.preventDefault();status(`${tr('已复制')}：${text}`);});
    if(navPos)paint();
  }
  function attendanceMenu(body){
    if(viewTerm)return;
    const th=[...body.closest('table').querySelectorAll('th')][1];if(!th)return;
    th.classList.add('records-th-menu');th.title=tr('点击展开选项');th.textContent=tr('出勤 /10')+' ▾';
    th.onclick=e=>{if(e.target.closest('.records-th-pop'))return;const open=th.querySelector('.records-th-pop');if(open){open.remove();return;}
      const pop=el('div',undefined,'records-th-pop');
      const toggle=el('button',showAbsences?'隐藏缺勤 / 补课次数':'显示缺勤 / 补课次数');toggle.type='button';
      toggle.onclick=async()=>{pop.remove();showAbsences=!showAbsences;
        if(showAbsences&&absenceClass!==book.class){try{status('正在读取缺勤记录…');await loadAbsences();status('');}catch(err){showAbsences=false;status(err.message,true);return;}}
        render();};
      const reg=el('button','📝 补课登记…');reg.type='button';
      reg.onclick=()=>{pop.remove();if(!window.openMakeupPopup){status('补课登记模块未加载。',true);return;}
        window.openMakeupPopup(book.class,async()=>{absenceClass=null;if(showAbsences){try{await loadAbsences();}catch(err){}}await load(book.class);});};
      pop.append(toggle,reg);th.append(pop);
      setTimeout(()=>document.addEventListener('click',function off(ev){if(!th.contains(ev.target)){pop.remove();document.removeEventListener('click',off);}}),0);};
  }
  // ★ 课堂记录：哪些课次已有记录；默认打开主界面所选课次，否则最近一次有记录的课
  function lessonRecorded(i){if(!book)return false;const base=5+i*3;for(let r=3;r<=42;r++){const a=book.inputs[C]?.[col(base)+r];if(a&&a!=='N/A')return true;}return false;}
  function latestLesson(){for(let i=23;i>=0;i--)if(lessonRecorded(i))return i;return 0;}
  let lessonFromBoard=null,onlineOpen=true;
  function scoreLegend(){const p=el('p',undefined,'records-note score-legend');p.append(el('span','总分不及格（低于 50）','score-fail'),' ',el('span','总分低于 60（50–59.9）','score-low'),' ',el('span','所有分数按进一法取整数（先保留一位小数再进一）：单项各自进一，总分 = 单项之和，等级按总分。平均分包含所有学生，空白按 0 计，也取整数。Excel 期末汇总同样按进一法计算。'));find('recordsContent').append(p);}
  async function loadGradeBooks(){
    gradeLoading=true;const names=[...find('recordsClass').options].map(o=>o.value),year=yearOf(book.class),out=[];
    for(const name of names.filter(n=>yearOf(n)===year)){
      try{const r=await fetch('/api/workbook?class='+encodeURIComponent(name)+termQuery());const b=await r.json();if(r.ok)out.push({name,summary:b.summary||[]});else out.push({name,error:b.error});}
      catch(e){out.push({name,error:e.message});}
    }
    gradeBooks={year,classes:out};gradeLoading=false;if(selected==='summary'&&summaryScope==='grade')render();
  }
  let ls={},lsDraft={};  // ★ 听说分项：已保存 / 未保存
  const el=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt!==undefined)e.textContent=tr(txt);if(cls)e.className=cls;return e;};
  const find=id=>document.getElementById(id);
  const col=n=>{let s='';for(;n;n=Math.floor((n-1)/26))s=String.fromCharCode(65+(n-1)%26)+s;return s;};
  const key=(sheet,cell)=>sheet+'|'+cell;
  const draftKey=()=>`classroom.records.${book.class}`;
  const display=v=>v===null||v===undefined||v===''?'—':String(v);
  function status(message,error=false){find('recordsStatus').textContent=tr(message);find('recordsStatus').className=error?'records-error':'';}
  function persist(){localStorage.setItem(draftKey(),JSON.stringify({revision:book.revision,changes,ls:lsDraft}));}
  const pending=()=>Object.keys(changes).length+Object.keys(lsDraft).length;
  function updateCount(){status(blocked?'草稿对应的 Excel 已改变。请先导出草稿留存，再放弃草稿并重新核对。':pending()?`有 ${pending()} 格未保存；草稿已保存在本机。`:'已读取数据。当前无未保存修改。',blocked);}
  function value(sheet,cell){return changes[key(sheet,cell)]?.value??book.inputs[sheet]?.[cell]??'';}
  function record(sheet,cell,v){
    const original=book.inputs[sheet]?.[cell]??'';
    if(String(original)===String(v))delete changes[key(sheet,cell)];else changes[key(sheet,cell)]={sheet,cell,value:v};
    persist();updateCount();
  }
  // ★ 听说分项：页面拆开听 /10、说 /10；Excel「听说 /20」= 听 + 说，只填一项时合计留空
  const lsKey=s=>s.id?String(s.id):'name:'+s.name;
  function lsSaved(u,s){return ls[String(u)]?.[lsKey(s)]||null;}
  function lsValue(u,s){return lsDraft[u+'|'+lsKey(s)]||lsSaved(u,s)||{listen:null,speak:null};}
  function lsRecord(u,s,part,v){
    const k=u+'|'+lsKey(s),saved=lsSaved(u,s)||{listen:null,speak:null},cur=lsValue(u,s),next={listen:cur.listen,speak:cur.speak,[part]:v};
    if(next.listen===saved.listen&&next.speak===saved.speak)delete lsDraft[k];else lsDraft[k]={...next,unit:u,key:lsKey(s)};
    const cell=col(3+u*3)+s.row,original=book.inputs[U]?.[cell]??'';
    const total=next.listen!==null&&next.speak!==null?next.listen+next.speak:(next.listen===null&&next.speak===null&&!lsSaved(u,s)?original:'');
    record(U,cell,total);
  }
  function paintTotal(out,u,s){
    const cell=col(3+u*3)+s.row,sp=lsValue(u,s),half=(sp.listen===null)!==(sp.speak===null);
    out.textContent=half?tr(sp.listen===null?'待补听':'待补说'):display(value(U,cell));
    out.classList.toggle('changed',!!changes[key(U,cell)]);out.classList.toggle('ls-half',half);
  }
  function unitTotal(u,s){  // ★ 单元测试合计 /50：听 + 说 + 认读 + 书写
    const out=el('output',undefined,'unit-total');
    out._paint=()=>{const sp=lsValue(u,s),rd=value(U,col(3+u*3+1)+s.row),wr=value(U,col(3+u*3+2)+s.row);
      const parts=[sp.listen,sp.speak,rd===''?null:Number(rd),wr===''?null:Number(wr)],have=parts.filter(v=>v!==null&&v!==undefined&&!isNaN(v));
      const miss=['听','说','认读','书写'].filter((_,i)=>parts[i]===null||parts[i]===undefined||isNaN(parts[i]));
      out.textContent=have.length?String(have.reduce((a,b)=>a+b,0)):'—';
      out.title=have.length&&miss.length?tr('还缺：')+miss.join('、'):'';out.classList.toggle('unit-total-part',!!(have.length&&miss.length));};
    out._paint();return out;}
  function lsTotal(u,s){const out=el('output',undefined,'ls-total');paintTotal(out,u,s);return out;}
  function lsField(u,s,part){
    const input=el('input');input.type='number';input.min=0;input.max=10;input.step=1;input.dataset.ls=part;
    const v=lsValue(u,s)[part];input.value=v===null||v===undefined?'':v;
    input.setAttribute('aria-label',tr(part==='listen'?'听 /10':'说 /10')+' '+s.name);
    if(lsDraft[u+'|'+lsKey(s)])input.classList.add('changed');
    input.addEventListener('input',()=>{
      if(input.value!==''&&!input.checkValidity())return;
      lsRecord(u,s,part,input.value===''?null:Number(input.value));
      const line=input.closest('tr');
      line.querySelectorAll('[data-ls]').forEach(e=>e.classList.toggle('changed',!!lsDraft[u+'|'+lsKey(s)]));
      const out=line.querySelector('.ls-total');if(out)paintTotal(out,u,s);
    });return input;
  }
  // ★ 在线测试：把拉回的成绩写成「未保存的修改」，跳到单元测试页让老师核对后再保存
  window.recordsApplyExamScores=(u,rows)=>{
    if(!book)return null;let applied=0;const missing=[],clamp=(v,max)=>Math.max(0,Math.min(max,Math.ceil(Math.round(v*10)/10)));  // ★ 进一法
    rows.forEach(r=>{const s=book.students.find(x=>x.name&&String(x.id)===String(r.id));if(!s){missing.push(r.id);return;}
      if(r.listen!=null){lsRecord(u,s,'listen',clamp(r.listen,10));applied++;}
      if(r.speak!=null){lsRecord(u,s,'speak',clamp(r.speak,10));applied++;}
      if(r.read!=null){record(U,col(4+u*3)+s.row,clamp(r.read,15));applied++;}
      if(r.write!=null){record(U,col(5+u*3)+s.row,clamp(r.write,15));applied++;}
    });
    selected='unit';unit=u;render();
    status(`已从在线测试写入 ${applied} 项（${['Unit 1','Unit 2','Unit 3','Unit 4','期末小测'][u]}）。黄色为未保存的修改，核对后点「保存」。${missing.length?' 名单里找不到学号：'+missing.join('、'):''}`);
    return {applied,missing};
  };
  function fitNote(input){
    if(!input.isConnected||!input.clientWidth)return;
    input.style.height='auto';
    input.style.height=(input.scrollHeight+2)+'px';
  }
  const noteWidths=new WeakMap();
  const noteResize=new ResizeObserver(entries=>entries.forEach(({target,contentRect})=>{
    if(noteWidths.get(target)!==contentRect.width){noteWidths.set(target,contentRect.width);fitNote(target);}
  }));
  function field(sheet,cell,wide=false){
    const spec=book.specs[sheet][cell];let input;
    if(spec.type==='stars'){
      const box=el('div'),stars=el('input'),warnings=el('input'),label=el('small');
      const current=String(value(sheet,cell));const raw=current.match(/^⭐×(\d+)/);
      const noteCell=col([...cell.match(/^[A-Z]+/)[0]].reduce((n,c)=>n*26+c.charCodeAt(0)-64,0)+1)+cell.match(/\d+$/)[0];
      const note=String(value(sheet,noteCell));const oldStars=note.match(/(?:^|；)星 (\d+)/),oldWarn=note.match(/(?:^|；)警告 (\d+)/);
      stars.type=warnings.type='number';stars.min=warnings.min='0';stars.step=warnings.step='1';
      stars.value=raw?raw[1]:oldStars?oldStars[1]:current==='⭐ Excellent'?'5':'0';
      warnings.value=oldWarn?oldWarn[1]:current.includes('Poor')?'1':'0';
      stars.setAttribute('aria-label',tr('星数 / 警告 / 参与分')+' '+cell);warnings.setAttribute('aria-label',tr('星数 / 警告 / 参与分')+' '+cell);
      const attCell=col([...cell.match(/^[A-Z]+/)[0]].reduce((n,c)=>n*26+c.charCodeAt(0)-64,0)-1)+cell.match(/\d+$/)[0];
      const paint=()=>{const att=String(value(sheet,attCell));if(!['✓ Present','⏰ Late'].includes(att)){label.textContent=tr('— 不计参与分');return;}  // ★ 留空/缺勤/N/A 不计
        const n=Number(stars.value),w=Number(warnings.value),score=w?(n?4:3):5+n;label.textContent=`${score} · ${tr(score>5?'Excellent':score<5?'Poor':'Normal')}`;};box._paint=paint;
      const change=()=>{
        if(!stars.checkValidity()||!warnings.checkValidity()||stars.value===''||warnings.value==='')return;
        const n=Number(stars.value),w=Number(warnings.value);record(sheet,cell,`⭐×${n}`);
        let text=String(value(sheet,noteCell));
        for(const [title,num] of [['星',n],['警告',w]]){const re=new RegExp(`(^|；)${title} \\d+`);text=re.test(text)?text.replace(re,(_,prefix)=>prefix+title+' '+num):text+(text?'；':'')+title+' '+num;}
        record(sheet,noteCell,text);const noteInput=[...find('recordsContent').querySelectorAll('[data-cell]')].find(e=>e.dataset.cell===noteCell&&e.dataset.sheet===sheet);if(noteInput)noteInput.value=text;
        paint();
      };
      stars.addEventListener('input',change);warnings.addEventListener('input',change);
      box.append(el('span','⭐ '),stars,el('span',' ⚠ '),warnings,label);paint();return box;
    }
    if(spec.type==='select'||spec.type==='student'){
      input=el('select');
      const options=spec.options||['',...book.students.filter(s=>s.name).map(s=>s.name)];
      options.forEach(v=>input.add(new Option(spec.options?tr(v||'留空'):(v||tr('留空')),v)));
    } else if(sheet===R&&/^D\d+$/.test(cell)){
      input=el('textarea',undefined,'records-roster-note');input.rows=1;
      noteResize.observe(input);
      requestAnimationFrame(()=>fitNote(input));
    } else {input=el('input');input.type=spec.type==='number'?'number':spec.type==='date'?'date':'text';if(spec.type==='number'){input.min=spec.min;input.max=spec.max;input.step=1;}}
    input.value=value(sheet,cell);input.dataset.sheet=sheet;input.dataset.cell=cell;
    if(spec.type==='date'){input.lang=reportLanguage();input.dataset.emptyDate=String(!input.value);}
    input.setAttribute('aria-label',cell);if(wide)input.dataset.wide='true';
    if(changes[key(sheet,cell)])input.classList.add('changed');
    input.addEventListener('input',()=>{
      if(input.tagName==='TEXTAREA')fitNote(input);
      if(spec.type==='date')input.dataset.emptyDate=String(!input.value);
      const v=spec.type==='number'&&input.value!==''?Number(input.value):input.value;
      record(sheet,cell,v);input.classList.toggle('changed',!!changes[key(sheet,cell)]);
    });return input;
  }
  function toolbar(){const t=el('div',undefined,'records-toolbar');find('recordsContent').append(t);return t;}
  function selectControl(parent,label,options,current,onchange){const l=el('label',label+' '),s=el('select');options.forEach((v,i)=>s.add(new Option(tr(v),String(i))));s.value=current;s.onchange=()=>onchange(Number(s.value));l.append(s);parent.append(l);return s;}
  function note(text){find('recordsContent').append(el('p',text,'records-note'));}
  function table(headers){const wrap=el('div',undefined,'records-table-wrap'),t=el('table',undefined,'records-table'),head=el('thead'),tr=el('tr'),body=el('tbody');headers.forEach(h=>tr.append(el('th',h)));head.append(tr);t.append(head,body);wrap.append(t);find('recordsContent').append(wrap);return body;}
  function row(body,label,fields){const tr=el('tr'),nameTd=el('td',label,'student-name');tr.append(nameTd);
    if(typeof label==='string'&&book){const st=book.students.find(x=>x.name&&plainLabel(x)===label),m=st&&markOf(st);if(m)nameTd.append(el('span',undefined,'mark-dot mark-'+m));}
   fields.forEach(f=>{const td=el('td');if(f instanceof Node)td.append(f);else td.textContent=display(f);tr.append(td);});body.append(tr);}
  function plainLabel(s){return `${s.row-4}. ${s.name||tr('（空位）')}`;}
  // ★ 好/差学生标记：只存本机，不写成绩表；在各录入页名字前显示，提醒录分时别录错
  const MARK_KEY='records-student-marks',MARK_ICON={good:'👍',bad:'⚠️'},MARK_NEXT={'':'good',good:'bad',bad:''};
  function allMarks(){try{return JSON.parse(localStorage.getItem(MARK_KEY)||'{}')||{};}catch{return {};}}
  const markKey=s=>(book?.class||'')+'|'+(s.id?String(s.id):'name:'+s.name);
  function markOf(s){return s?.name?allMarks()[markKey(s)]||'':'';}
  function setMark(s,v){const m=allMarks();if(v)m[markKey(s)]=v;else delete m[markKey(s)];try{localStorage.setItem(MARK_KEY,JSON.stringify(m));}catch{}}
  function studentLabel(s){return plainLabel(s);}  // ★ 标记不放进文字，只在名字后面加一个小圆点
  function markButton(s,line){
    const b=el('button',undefined,'mark-btn');b.type='button';b.title=tr('标记');
    const paint=()=>{const m=markOf(s);b.replaceChildren(m?el('span',undefined,'mark-dot mark-'+m):el('span','○','mark-empty'));b.classList.toggle('marked',!!m);};
    b.addEventListener('mousedown',e=>e.stopPropagation());b.addEventListener('dblclick',e=>e.stopPropagation());
    b.onclick=e=>{e.stopPropagation();setMark(s,MARK_NEXT[markOf(s)]);paint();};paint();return b;}

  function students(){return book.students.filter(s=>s.name);}
  function reportLanguage(){return typeof uiLanguage==='undefined'?'zh':(reportCopy[uiLanguage]?uiLanguage:'zh');}
  function localizedSummary(student,language,copy){
    if(language==='en')return student.comment||copy.empty;
    const values=student.values||[],total=values[7],grade=values[8];
    if(total===null||total===undefined||total==='')return copy.empty;
    const attendance=Number(values[0])||0,participation=Number(values[1])||0,languageScore=[2,3,4].reduce((n,i)=>n+(Number(values[i])||0),0),project=[5,6].reduce((n,i)=>n+(Number(values[i])||0),0);
    if(language==='ar'){
      const clauses=[attendance>=9?'الحضور ممتاز.':'يحتاج الحضور إلى مزيد من الانتظام.',participation>=8?'المشاركة الصفية إيجابية.':'يُنصح بمشاركة أكثر فاعلية في الصف.',languageScore>=35?'مهارات اللغة الصينية تتقدم بصورة جيدة.':'تحتاج مهارات اللغة الصينية إلى مزيد من التدريب والدعم.',project>=21?'أداء المشروع جيد.':'يُنصح بمشاركة أكبر في أعمال المشروع.'];
      return `حصل ${student.name} على مجموع ${total}/100 (التقدير ${grade||'—'}) هذا الفصل. ${clauses.join(' ')}`;
    }
    const clauses=[attendance>=9?'出勤表现优秀。':'出勤方面还需要更加稳定。',participation>=8?'课堂参与积极。':'建议更加积极地参与课堂活动。',languageScore>=35?'中文语言技能进步良好。':'中文语言技能还需要更多练习和支持。',project>=21?'项目学习表现良好。':'建议进一步投入项目学习。'];
    return `${student.name} 本学期总分为 ${total}/100（等级 ${grade||'—'}）。${clauses.join('')}`;
  }
  // ★ 学期：查看已存档学期（只读）/ 开始新学期 / 撤销
  let termState=null,viewTerm='';
  const termQuery=()=>viewTerm?'&term='+encodeURIComponent(viewTerm):'';
  async function loadTerm(){
    try{const r=await fetch('/api/term');termState=await r.json();if(!r.ok)throw Error(termState.error);}catch(e){termState=null;return;}
    const nb=find('recordsNewTerm');nb.hidden=!termState.archives.length;nb.textContent=tr('撤销新学期…');
    const sel=find('recordsTerm');sel.replaceChildren(...['Term 1','Term 2','Term 3'].map((t,i)=>{  // ★ T1/T2/T3 都列出来：当前学期可编辑，已存档的只读查看，还没开始的灰掉
      const a=termState.archives.find(x=>x.term===t&&x.year===termState.year);
      if(a)return new Option('T'+(i+1),a.id);
      if(t===termState.current)return new Option('T'+(i+1),'');
      const o=new Option('T'+(i+1),'__later');o.disabled=true;return o;}));sel.title=termState.label;sel.value=viewTerm;
  }
  function applyArchiveMode(){
    app.classList.toggle('records-archived',!!viewTerm);
    if(!viewTerm)return;
    find('recordsSave').hidden=true;
    find('recordsContent').querySelectorAll('input,select:not(.records-toolbar select),textarea,.records-restore,.mark-btn').forEach(x=>{x.disabled=true;});
    if(!find('recordsContent').querySelector('.records-archive-note')){const a=termState?.archives.find(x=>x.id===viewTerm);const n=el('p',`正在查看存档：${a?.label||viewTerm}。只能查看和保存 PDF，不能修改。`,'records-note records-archive-note');find('recordsContent').prepend(n);}
  }
  function newTermDialog(){
    if(busy)return;if(!termState){status('读取学期信息失败，请重新打开。',true);return;}
    if(pending()){status('请先保存或放弃本页未保存的修改。',true);return;}
    const back=el('div',undefined,'summary-detail-back'),box=el('div',undefined,'summary-detail');back.append(box);
    const head=el('div',undefined,'summary-detail-head');head.append(el('h3',`学期 · 当前：${termState.label}`));const x=el('button','✕');x.type='button';x.onclick=()=>back.remove();head.append(x);box.append(head);
    const body=el('div',undefined,'summary-detail-body');box.append(body);
    const label={'Term 2':'第二学期','Term 3':'第三学期'}[termState.next]||termState.next;
    if(false){
      [['开始'+label+'会做这些事：',''],
       ['1. 把本学期所有班级的 Excel 和星星榜记录原样存档到「学期存档」文件夹，随时可以在上方「学期」里切回去查看（只读）。','li'],
       ['2. 每个班的 Excel 用原模板清空：课堂记录、单元测试、PBL 全部清空，学期改为 '+termState.next+'。','li'],
       ['3. 名单按各班现在的学生带过去（已移出的不带，换过班的按新班），学号和备注（SEN 信息）保留，转入日期清空。','li'],
       ['4. 星星总积分清零；固定分组、课堂分层、小班长、好坏学生标记、课堂进度、外出卡、第 12 周记录全部清空。','li'],
       ['5. 开始前请先关闭所有班级的 Excel。做错了可以在这里撤销。','li']].forEach(([t,c])=>body.append(el('p',t,c?'records-note':'')));
    }else body.append(el('p','开始新学期请在点名页顶部的学期（T1/T2/T3）里选择。这里可以撤销上一次开始的新学期：恢复存档里的 Excel 和记录，当前学期已录入的内容会先备份到「历史文件」。'));
    const foot=el('div',undefined,'summary-detail-foot');box.append(foot);
    const cancel=el('button','关闭');cancel.type='button';cancel.onclick=()=>back.remove();foot.append(cancel);
    const last=termState.archives[termState.archives.length-1];
    if(last){const undo=el('button',`撤销，回到 ${last.label}`);undo.type='button';undo.onclick=()=>runTerm({action:'undo'},`确定撤销？\n\n将回到 ${last.label}：恢复存档里的 Excel 和记录。${termState.label} 已录入的内容会先备份到「历史文件」。`,back);foot.append(undo);}
    if(false){const go=el('button',`开始${label}`,'primary');go.type='button';go.onclick=()=>runTerm({next:termState.next},`确定开始${label}？\n\n本学期记录会整体存档（只读），各班 Excel 将清空重新开始，星星总积分清零。`,back);foot.append(go);}
    back.addEventListener('mousedown',e=>{if(e.target===back)back.remove();});app.append(back);
  }
  async function runTerm(payload,question,back){
    if(!await window.niceConfirm(tr(question)))return;
    busy=true;status('正在处理，请稍候（大约 10 秒）…');back.querySelectorAll('button').forEach(b=>b.disabled=true);
    try{
      const r=await fetch('/api/new-term',{method:'POST',headers:{'Content-Type':'application/json','X-Classroom-Token':window.classroomConnection.token},body:JSON.stringify(payload)});
      const res=await r.json();if(!r.ok)throw Error(res.error);
      Object.keys(localStorage).filter(k=>k.startsWith('classroom.records.')).forEach(k=>localStorage.removeItem(k));
      status('完成，正在重新载入…');setTimeout(()=>location.reload(),400);
    }catch(e){busy=false;back.querySelectorAll('button').forEach(b=>b.disabled=false);status(e.message,true);alert(e.message);}
  }
  function render(){
    queueMicrotask(applyArchiveMode);
    noteResize.disconnect();
    localizeShell();
    find('recordsContent').replaceChildren();
    find('recordsNav').querySelectorAll('button').forEach(b=>b.classList.toggle('active',b.dataset.tab===selected));
    find('recordsSave').hidden=['summary','all','guide'].includes(selected);
    find('recordsPrint').hidden=!['summary','student','all'].includes(selected);
    if(selected==='tests'){  // ★ 在线测试：独立保存，不写成绩表
      find('recordsSave').hidden=true;find('recordsPrint').hidden=true;status('在线测试单独保存在「在线测试」文件夹，不影响成绩表。');
      if(window.renderOnlineTests)window.renderOnlineTests(find('recordsContent'),{className:book.class,students:students()});else note('在线测试模块未加载。');return;
    }
    if(selected==='roster'){
      const t=toolbar();t.classList.add('records-metadata');[['学校', 'C1'],['教师','G1'],['学期','C2'],['表内班级','E2']].forEach(([title,a])=>{const l=el('label',title+' ');
        if(a==='C2'){const show=el('input');show.type='text';show.readOnly=true;show.disabled=true;show.value='T'+String(value(R,'C2')||termState?.current||'').replace(/\D/g,'');show.title=tr('学期跟着点名页顶部的学期走，开始新学期时自动更新');l.append(show);}  // ★ 学期跟着前面走
        else l.append(field(R,a));t.append(l);});
      note(`对应文件：${book.class}.xlsx。表内班级文字按原文件显示，修改后保存即可纠正。保留固定的 40 个学生位置；添加学生使用空位，已有记录随位置保留。`);
      const confirm=el('label');const check=el('input');check.type='checkbox';check.id='confirmIdentity';confirm.append(check,document.createTextNode(' '+tr('我已核对记录归属，确认更换已有记录的学号或清空姓名（原行成绩不会自动清除）')));find('recordsContent').append(confirm);
      const body=table(['位置','学生姓名','学号','备注','转入日期']);body.closest('table').classList.add('records-roster-table');book.students.forEach(s=>{  // ★ 名单表按内容收紧、靠左
        row(body,String(s.row-4),[field(R,'B'+s.row,true),field(R,'C'+s.row),field(R,'D'+s.row,true),field(R,'E'+s.row)]);
        // ★ 撤回移出：以已保存的 Excel 为准判断是否已移出
        if(String(book.inputs[R]?.['D'+s.row]||'').startsWith('【已移出】')){
          const b=el('button',tr('撤回移出'),'records-restore');b.type='button';b.onclick=()=>restoreStudent(s);
          body.lastElementChild.firstElementChild.append(b);
        }
      });
    }else if(selected==='class'){
      selectControl(toolbar(),'课次',Array.from({length:24},(_,i)=>`第 ${Math.floor(i/2)+1} 周 · 第 ${i%2+1} 节`+(lessonRecorded(i)?' ✓':'')),lesson,v=>{lesson=v;render();});
      note('这里可补记或修改。参与分只统计出勤和迟到的课次；缺勤和 outside 只影响出勤，不计入参与分平均；N/A 和整节未录入均不计入。');
      if(lesson>=22)note('第 12 周只保存在星星榜（额外课次.json），不写入成绩表，也不计入期末汇总的出勤和参与分；星星会计入积分总榜。');
      const body=table(['学生','出勤','星数 / 警告 / 参与分','备注']);
      book.students.forEach(s=>{const r=s.row-2,base=5+lesson*3;const fields=[0,1,2].map(j=>col(base+j)+r);if(s.name||fields.some(a=>value(C,a)!==''))row(body,studentLabel(s),fields.map(a=>field(C,a,true)));});
      body.addEventListener('change',e=>{if(e.target.tagName==='SELECT')e.target.closest('tr')?.querySelectorAll('div').forEach(d=>d._paint?.());});
    }else if(selected==='unit'){
      const t=toolbar();selectControl(t,'测评',['Unit 1','Unit 2','Unit 3','Unit 4','期末小测'],unit,v=>{unit=v;render();});
      if(unit<4){const l=el('label','主题 ');l.append(field(U,col(3+unit*3)+'3'));t.append(l);}

      note('听、说各 10 分，认读和书写各 15 分；填写整数。听 + 说自动相加写进成绩表 的「听说 /20」（只填一项时先不写）。最后一列是本次测评合计 /50。未进行的测评留空，0 表示实际得分为零。可从 Excel 复制「听 说 认读 书写」多行多列，点击第一个输入格粘贴。');
      // ★ 在线测试已移到主界面「📝 在线测试」，这里只保留分数
      const body=table(['学生','听 /10','说 /10','认读 /15','书写 /15','合计 /50']);book.students.forEach(s=>{const fields=[0,1,2].map(j=>col(3+unit*3+j)+s.row),sp=lsValue(unit,s);if(s.name||fields.some(a=>value(U,a)!=='')||sp.listen!==null||sp.speak!==null)row(body,studentLabel(s),[lsField(unit,s,'listen'),lsField(unit,s,'speak'),field(U,fields[1]),field(U,fields[2]),unitTotal(unit,s)]);});
      body.addEventListener('input',e=>{e.target.closest('tr')?.querySelector('.unit-total')?._paint?.();});
      // ★ 点击表头「说 /10」展开选项：说 = 参与分
      const speakTh=[...body.closest('table').querySelectorAll('th')][2];
      if(speakTh){speakTh.classList.add('records-th-menu');speakTh.title=tr('点击展开选项');speakTh.textContent=tr('说 /10')+' ▾';
        speakTh.onclick=e=>{if(e.target.closest('.records-th-pop'))return;const open=speakTh.querySelector('.records-th-pop');if(open){open.remove();return;}
          const pop=el('div',undefined,'records-th-pop');
          const fill=over=>{const part=new Map((book.summary||[]).map(x=>[x.row,(x.raw||x.values)?.[1]]));let n=0,kept=0;
            students().forEach(st=>{const v=part.get(st.row);if(typeof v!=='number')return;if(!over&&lsValue(unit,st).speak!==null){kept++;return;}lsRecord(unit,st,'speak',Math.max(0,Math.min(10,Math.round(v))));n++;});
            render();status(`已用参与分填写「说」${n} 人${kept?`，保留原分数 ${kept} 人`:''}；参与分按 Excel 已保存的课堂记录计算。核对后点「保存」。`);};
          for(const [label,over] of [['说 = 参与分（只填空格）',false],['说 = 参与分（全部覆盖）',true]]){const b=el('button',label);b.type='button';b.onclick=()=>fill(over);pop.append(b);}
          speakTh.append(pop);
          setTimeout(()=>document.addEventListener('click',function off(ev){if(!speakTh.contains(ev.target)){pop.remove();document.removeEventListener('click',off);}}),0);};}
    }else if(selected==='pbl'){
      const t=toolbar();selectControl(t,'项目',['PBL 1','PBL 2','PBL 3','PBL 4'],project,v=>{project=v;render();});
      const l=el('label','任务名称 ');l.append(field(P,col(3+project*2)+'2'));t.append(l);
      note('过程与成果各 15 分。按已填项目平均，未开展的项目留空。支持从 Excel 粘贴多行多列。');
      const body=table(['学生','过程 /15','成果 /15']);book.students.forEach(s=>{const fields=[0,1].map(j=>col(3+project*2+j)+(s.row-1));if(s.name||fields.some(a=>value(P,a)!==''))row(body,studentLabel(s),fields.map(a=>field(P,a)));});
    }else if(selected==='summary'){
      const t=toolbar();selectControl(t,'范围',['本班','全年级'],summaryScope==='grade'?1:0,v=>{summaryScope=v?'grade':'class';if(v)gradeBooks=null;render();});
      note('依据 Excel 当前已保存输入和原模板公式即时计算；未保存草稿不计入。原 Excel 的公式及格式保持不变。');
      scoreLegend();
      if(summaryScope==='class'){
        const body=table(['学生',...categories]);
        book.summary.forEach(s=>{row(body,plainLabel(s),s.values);markScores(body.lastElementChild,s.values,1);{const r=body.lastElementChild;r.cells[0].querySelector('.mark-dot')?.remove();r.cells[0].prepend(markButton(s,r));}
          const a=showAbsences&&absenceMap?.get(String(s.id));  // ★ 出勤格旁显示缺勤 / 补课
          if(a){const td=body.lastElementChild.cells[1];const tag=el('span',undefined,'records-abs-tag');tag.textContent=[a.pending?`${tr('缺')}${a.pending}`:'',a.done?`${tr('已补')}${a.done}`:''].filter(Boolean).join(' · ');tag.style.cssText='margin-left:6px;font-size:12px;color:'+(a.pending?'#b31515':'#28613b');td.append(tag);}
        });
        attendanceMenu(body);
        const avg=averages(book.summary);row(body,`${tr('班级平均')}（${book.summary.length} ${tr('人')}）`,avg);
        body.lastElementChild.classList.add('records-avg-row');markScores(body.lastElementChild,avg,1);totalFirst(body,1);keyCols(body,1);{const t=body.closest('table');t.classList.add('summary-fixed');[...body.rows].forEach(r=>{const c=r.cells[0];if(c)c.title=c.textContent.replace(/^○/,'').trim();});}cellNav(body,(r,c)=>{const st=book.summary[r];if(!st)return;if(c===0){status('双击分数格可修改该项明细。');return;}openDetail(st,c>=3?c-3:7);});
      }else{
        if(!gradeBooks||gradeBooks.year!==yearOf(book.class)){if(!gradeLoading)loadGradeBooks();note('正在读取同年级各班的数据…');}
        else{
          const body=table(['班级','人数',...categories]),all=[];
          gradeBooks.classes.forEach(c=>{
            if(c.error){row(body,c.name,[c.error]);return;}
            all.push(...c.summary);const avg=averages(c.summary);
            row(body,c.name,[c.summary.length,...avg]);markScores(body.lastElementChild,avg,2);
            if(c.name===book.class)body.lastElementChild.classList.add('records-current-row');
          });
          const avg=averages(all);row(body,`${gradeBooks.year} ${tr('年级平均')}`,[all.length,...avg]);
          body.lastElementChild.classList.add('records-avg-row');markScores(body.lastElementChild,avg,2);totalFirst(body,2);keyCols(body,2);cellNav(body);
          const b=el('button','重新读取');b.type='button';b.onclick=()=>{gradeBooks=null;render();};t.append(b);
        }
      }
    }else if(selected==='student'||selected==='all'){
      const language=reportLanguage(),copy=reportCopy[language];let reports=book.reports;
      if(selected==='student'){
        const t=toolbar();t.classList.add('student-report-toolbar');const choices=students();
        if(!choices.length){note('请先录入学生名单。');return;}
        if(!choices.some(s=>s.row===reportRow))reportRow=choices.find(s=>s.name===value(S,'C3'))?.row||choices[0].row;
        const studentSelect=selectControl(t,copy.student,choices.map(studentLabel),choices.findIndex(s=>s.row===reportRow),v=>{reportRow=choices[v].row;record(S,'C3',choices[v].name);render();});studentSelect.classList.add('student-report-select');
        reports=reports.filter(s=>s.row===reportRow);
      }
      reports.forEach(s=>{
        const section=el('article',undefined,'report-page');section.lang=language;section.dir=language==='ar'?'rtl':'ltr';section.append(el('h2',copy.title));
        section.append(el('p',`${s.name}\n${copy.id}：${s.id}\n${copy.school}：${book.metadata.C1||''}\n${copy.className}：${book.metadata.E2||''}（${book.class}）  ${copy.term}：${tr(book.metadata.C2||'')}\n${copy.teacher}：${book.metadata.G1||''}  ${book.metadata.I1||''}`));
        const t=el('table',undefined,'records-table');copy.categories.forEach((c,i)=>{const tr=el('tr');tr.append(el('td',c),el('td',display(s.values[i])));t.append(tr);});section.append(t);
        section.append(el('p',copy.summary),el('p',localizedSummary(s,language,copy)),el('p',`${copy.signature}：________________    ${copy.date}：________________`,'signature'));
        find('recordsContent').append(section);
      });
    }else{
      const guides={
        zh:{title:'总表 · 怎么用',intro:'名单、记录、成绩和报告，五步完成。',steps:[
          ['先核对班级和名单','在星星榜选好班级，再打开总表。进入「班级与名单」修改资料、姓名和学号；新增学生填在空位。'],
          ['按课次查看或补记','进入「课堂记录」，选好周次和课次，再填写出勤、星星、警告及备注。修改以前的记录也在这里。'],
          ['测评、项目做完再填分','在「单元测试 / 期末小测」和「PBL 项目」录入整数分数。未开展的项目留空，0 表示实际得零分；听说、认读、书写各取 Unit 1–4 和期末小测中的最高分。'],
          ['改完记得保存','先关闭正在 Excel 中打开的班级文件，再点「保存修改」。未保存的修改会保留为本机草稿；以页面提示保存成功为准。'],
          ['看汇总，打印报告','「期末汇总」查看已保存的成绩；「学生报告」选一人，「全班报告」查看全班。点击「打印 / 保存 PDF」导出，界面和报告跟随中英阿语言切换。']
        ]},
        en:{title:'Overview · Quick Guide',intro:'Rosters, records, scores and reports—in five steps.',steps:[
          ['Check the class and roster','Choose the class on Starboard, then open Overview. In Class & Roster, edit details, names and student IDs. Add students in empty slots.'],
          ['Review or update a lesson','Open Class Records and select the week and lesson. Enter attendance, stars, warnings and notes. Earlier lessons can be edited here too.'],
          ['Enter scores after assessment','Use Unit Tests / Final Quiz and PBL Projects to enter whole-number scores. Leave unassessed items blank; 0 means an actual zero. Listening/speaking, recognition and writing each take the highest score across Units 1–4 and the final quiz.'],
          ['Save your changes to Excel','Close the class workbook in Excel, then select Save Changes to Excel. Unsaved edits stay in a local draft. Check the on-screen confirmation that saving succeeded.'],
          ['View summaries and print reports','Term Summary shows saved scores. Choose one student in Student Report, or use All Reports for the class. Select Print / Save PDF to export. The interface and reports follow your Chinese, English or Arabic language choice.']
        ]},
        ar:{title:'نظرة عامة · دليل سريع',intro:'القوائم والسجلات والدرجات والتقارير في خمس خطوات.',steps:[
          ['تحقق من الصف وقائمة الطلاب','اختر الصف في لوحة النجوم ثم افتح النظرة العامة. عدّل البيانات والأسماء وأرقام الطلاب في الصف وقائمة الطلاب، وأضف الطلاب في الأماكن الفارغة.'],
          ['راجع الحصة أو حدّث سجلها','افتح سجلات الحصص واختر الأسبوع والحصة. أدخل الحضور والنجوم والتحذيرات والملاحظات. يمكنك أيضًا تعديل الحصص السابقة هنا.'],
          ['أدخل الدرجات بعد التقييم','أدخل درجات صحيحة في اختبارات الوحدات / الاختبار الختامي ومشاريع التعلم. اترك ما لم يُقيّم فارغًا؛ والصفر درجة فعلية. اختر احتساب الاختبار الختامي في المتوسط عند الحاجة.'],
          ['احفظ التعديلات في Excel','أغلق ملف الصف المفتوح في Excel ثم اختر حفظ التعديلات في Excel. تبقى التعديلات غير المحفوظة كمسودة محلية. تحقق من رسالة نجاح الحفظ.'],
          ['اعرض الملخصات واطبع التقارير','يعرض ملخص الفصل الدراسي الدرجات المحفوظة. اختر طالبًا في تقرير الطالب أو افتح تقارير جميع الطلاب. اختر طباعة / حفظ PDF للتصدير. تتبع الواجهة والتقارير اللغة المختارة: الصينية أو الإنجليزية أو العربية.']
        ]}
      };
      const guide=guides[reportLanguage()],section=el('section',undefined,'records-guide');
      section.append(el('h2',guide.title),el('p',guide.intro,'records-guide-intro'));
      const list=el('ol');guide.steps.forEach(([title,body])=>{const item=el('li'),content=el('div');content.append(el('h3',title),el('p',body));item.append(content);list.append(item);});
      section.append(list);find('recordsContent').append(section);
    }
    updateCount();
  }
  async function load(name){
    busy=true;find('recordsSave').disabled=true;status('正在读取数据 并计算报告…');
    try{
      const r=await fetch('/api/workbook?class='+encodeURIComponent(name)+termQuery());const b=await r.json();if(!r.ok)throw Error(b.error);
      const lr=await fetch('/api/listen-speak?class='+encodeURIComponent(name)+termQuery(),{headers:{'X-Classroom-Token':window.classroomConnection.token}});const lb=await lr.json();if(!lr.ok)throw Error(lb.error);
      book=b;ls=lb||{};syncClassOptions(book.class);changes={};lsDraft={};blocked=false;
      lesson=lessonFromBoard!==null&&cur()?.excelClass===book.class?lessonFromBoard:latestLesson();
      const draft=viewTerm?null:JSON.parse(localStorage.getItem(draftKey())||'null');  // ★ 存档学期不碰草稿
      if(draft&&(Object.keys(draft.changes||{}).length||Object.keys(draft.ls||{}).length)){
        if(draft.revision===book.revision){changes=draft.changes||{};lsDraft=draft.ls||{};}
        else localStorage.removeItem(draftKey());
      }
      render();
    }catch(e){status(e.message,true);}finally{busy=false;find('recordsSave').disabled=blocked;}
  }
  function syncClassOptions(preferred){
    const select=find('recordsClass');
    // ★ 总表可切换所有班级
    const all=(typeof data==='undefined'?[]:(data.classes||[])).filter(c=>c.excelClass).map(c=>({label:c.name||c.excelClass,value:c.excelClass}));
    const choices=all.slice();if(preferred&&!choices.some(c=>c.value===preferred))choices.unshift({label:preferred,value:preferred});
    select.replaceChildren(...choices.map(c=>new Option(c.label,c.value)));
    if(preferred)select.value=preferred;
  }
  async function restoreStudent(s){
    if(busy||blocked)return;
    if(Object.keys(changes).length){status('请先保存或放弃本页未保存的修改，再撤回移出。',true);return;}
    const name=String(book.inputs[R]['B'+s.row]||'').replace(/\s*【已移出】\s*$/,''),id=String(book.inputs[R]['C'+s.row]||'');
    if(!await window.niceConfirm(tr('撤回移出')+'：'+name+'？\n\n'+tr('该学生及全部记录将按姓名顺序搬回名单原位置，备注中的“已移出”标记会去掉，其余备注保留。')))return;
    busy=true;find('recordsSave').disabled=true;status('正在撤回移出…');
    try{
      const r=await fetch('/api/student',{method:'POST',headers:{'Content-Type':'application/json','X-Classroom-Token':window.classroomConnection.token},body:JSON.stringify({class:book.class,revision:book.revision,action:'restore',id})});
      const result=await r.json();if(!r.ok)throw Error(result.error);
      const c=typeof data==='undefined'?null:data.classes.find(c=>c.excelClass===book.class);
      if(c){const prior=new Map(c.ids.map((sid,i)=>[String(sid),c.scores[i]]));c.ids=result.students.map(x=>String(x.id));c.roster=result.students.map(x=>x.name);c.numbers=result.students.map(x=>x.number);c.joinDates=result.students.map(x=>x.joinDate||'');c.scores=c.ids.map(sid=>prior.get(sid)||{star:0,warn:0,att:0});c.hist=[];save();}
      busy=false;await load(book.class);
      window.dispatchEvent(new Event('classroom-record-saved'));
      status(tr('已撤回移出')+'：'+name);
    }catch(e){status(e.message,true);}finally{busy=false;find('recordsSave').disabled=blocked;}
  }
  async function saveChanges(){
    if(busy||blocked||viewTerm)return;
    if(!pending()){status('当前没有需要保存的修改。');return;}
    const invalid=find('recordsContent').querySelector('input:invalid');if(invalid){invalid.reportValidity();return;}
    busy=true;find('recordsSave').disabled=true;status('正在保存…');
    try{
      let result={changed:0};
      if(Object.keys(changes).length){
        const r=await fetch('/api/edit',{method:'POST',headers:{'Content-Type':'application/json','X-Classroom-Token':window.classroomConnection.token},body:JSON.stringify({class:book.class,revision:book.revision,edits:Object.values(changes),confirmIdentity:!!find('confirmIdentity')?.checked})});
        result=await r.json();if(!r.ok)throw Error(result.error);changes={};
      }
      if(Object.keys(lsDraft).length){  // ★ 听说分项：Excel 合计保存成功后再存分项
        const r=await fetch('/api/listen-speak',{method:'POST',headers:{'Content-Type':'application/json','X-Classroom-Token':window.classroomConnection.token},body:JSON.stringify({class:book.class,entries:Object.values(lsDraft)})});
        const b=await r.json();if(!r.ok)throw Error(b.error);lsDraft={};
      }
      localStorage.removeItem(draftKey());
      await load(book.class);
      const c=data.classes.find(c=>c.excelClass===book.class);
      if(c){const oldIds=JSON.stringify(c.ids),prior=new Map(c.ids.map((id,i)=>[String(id),c.scores[i]]));c.roster=students().map(s=>s.name);c.ids=students().map(s=>String(s.id));c.scores=c.ids.map(id=>prior.get(id)||{att:0,star:0,warn:0});if(oldIds!==JSON.stringify(c.ids))c.hist=[];save();}
      window.dispatchEvent(new Event('classroom-record-saved'));
      status(`已保存 ${result.changed} 格到 ${book.class}；页面汇总和报告已更新。`);
    }catch(e){status(e.message,true);}finally{busy=false;find('recordsSave').disabled=blocked;}
  }
  function start(){
    if(app)return;
    app=el('section');app.id='recordsApp';app.hidden=true;
    app.innerHTML='<header class="records-header"><h1>学期记录</h1><label class="records-class"><select id="recordsClass" aria-label="班级"></select></label><label class="records-term"><select id="recordsTerm" aria-label="学期"></select></label><button id="recordsNewTerm" type="button">新学期…</button><div id="recordsLang" class="records-lang" role="group"><button data-language="zh">中文</button><button data-language="en">EN</button><button data-language="ar">العربية</button></div><button id="recordsClose">返回星星榜</button></header><nav id="recordsNav" class="records-nav"></nav><main id="recordsContent" class="records-content"></main><footer class="records-footer"><span id="recordsStatus" role="status"></span><button id="recordsPrint">保存 PDF</button><button id="recordsSave" class="primary">保存</button></footer>';
    document.body.append(app);
    const launch=el('button',window.classroomText?.('records')||'总表');launch.id='recordsLaunch';launch.onclick=()=>window.openClassroomRecords();document.querySelector('.bar').insertBefore(launch,find('finish'));
    syncClassOptions();
    tabs.forEach(([id,title])=>{const b=el('button',title);b.dataset.tab=id;b.onclick=()=>{if(busy)return;if(selected==='unit'&&id!=='unit'&&window.onlineTestsDirty?.()&&!confirm(tr('在线测试有未保存的修改，确定离开吗？')))return;selected=id;render();};find('recordsNav').append(b);});
    find('recordsClass').onchange=()=>{const back=()=>{find('recordsClass').value=book?.class||'9A';};if(busy)return back();
      if(selected==='unit'&&window.onlineTestsDirty?.()&&!confirm(tr('在线测试有未保存的修改，确定离开吗？')))return back();
      load(find('recordsClass').value);};
    find('recordsClose').onclick=()=>{if(busy)return;app.hidden=true;if(cur())renderBoard();};
    find('recordsNewTerm').onclick=newTermDialog;
    find('recordsTerm').onchange=()=>{if(busy){find('recordsTerm').value=viewTerm;return;}
      if(pending()&&!confirm(tr('有未保存的修改，切换学期后仍保留为草稿。继续？'))){find('recordsTerm').value=viewTerm;return;}
      viewTerm=find('recordsTerm').value;gradeBooks=null;absenceClass=null;showAbsences=false;load(find('recordsClass').value||book?.class||'9A');};
    // Retain access to the original board renderer (not this module's renderer).
    const renderBoard=window.render;
    find('recordsSave').onclick=saveChanges;
    find('recordsPrint').onclick=()=>window.print();
    find('recordsLang').onclick=e=>{const b=e.target.closest('[data-language]');if(!b||busy)return;  // ★ 三语：沿用主界面的语言开关
      const main=document.querySelector(`#languageSwitch [data-language="${b.dataset.language}"]`);
      if(main)main.click();else{try{uiLanguage=b.dataset.language;}catch{}render();}};
    find('languageSwitch')?.addEventListener('click',()=>{if(!app.hidden&&book&&!busy){const confirmed=find('confirmIdentity')?.checked;queueMicrotask(()=>{render();if(find('confirmIdentity'))find('confirmIdentity').checked=!!confirmed;});}});
    // ★ 方向键（像 Excel）：↑↓（和回车）在同一列上下移动；←→ 左右移动 —— 文字格在「刚进来全选」或光标已在最左/最右时才跳格，正在改字时照常移动光标
    const caretAt=t=>{try{return {s:t.selectionStart,e:t.selectionEnd,len:t.value.length};}catch{return null;}};  // 日期、数字格没有光标位置
    app.addEventListener('keydown',e=>{
      const t=e.target;if(!t.matches?.('.records-table input,.records-table select,.records-table textarea')||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.isComposing)return;
      if(t.type==='checkbox')return;
      const tr=t.closest('tr'),body=t.closest('tbody');if(!tr||!body)return;
      const cells=r=>[...r.querySelectorAll('input:not([type=checkbox]),select,textarea')],col=cells(tr).indexOf(t),rows=[...body.rows],ri=rows.indexOf(tr);
      const c=caretAt(t),all=c&&c.len>0&&c.s===0&&c.e===c.len,area=t.tagName==='TEXTAREA';
      let target=null;
      if(e.key==='ArrowDown'||(e.key==='Enter'&&t.tagName==='INPUT')){
        if(t.tagName==='SELECT'&&e.key==='ArrowDown')return;
        if(area&&c&&!all&&t.value.slice(c.e).includes('\n'))return;  // 备注：不在最后一行就照常往下
        for(let i=ri+1;i<rows.length&&!target;i++)target=cells(rows[i])[col];}
      else if(e.key==='ArrowUp'){
        if(t.tagName==='SELECT')return;
        if(area&&c&&!all&&t.value.slice(0,c.s).includes('\n'))return;  // 备注：不在第一行就照常往上
        for(let i=ri-1;i>=0&&!target;i--)target=cells(rows[i])[col];}
      else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        if(t.type==='date'||t.tagName==='SELECT')return;  // 日期：←→ 在年/月/日之间切换
        const forward=(e.key==='ArrowRight')!==(app.dir==='rtl');
        if(t.type!=='number'&&c&&!all&&c.len>0&&!(c.s===c.e&&(forward?c.e===c.len:c.s===0)))return;  // 正在改字：照常移动光标
        target=cells(tr)[col+(forward?1:-1)];}
      else return;
      e.preventDefault();if(target){target.focus();if(target.select&&(target.tagName==='INPUT'||target.tagName==='TEXTAREA')&&target.type!=='date')target.select();}
    });
    app.addEventListener('paste',e=>{
      if(!e.target.matches('.records-table input')||!(e.target.dataset.sheet||e.target.dataset.ls))return;
      const text=e.clipboardData.getData('text/plain');if(!/[\t\n]/.test(text))return;e.preventDefault();
      const rows=[...e.target.closest('tbody').rows],startRow=rows.indexOf(e.target.closest('tr')),startCol=[...rows[startRow].querySelectorAll('input,select,textarea')].indexOf(e.target);
      const pasted=text.replace(/\r/g,'').replace(/\n$/,'').split('\n').map(r=>r.split('\t'));let writes=[];
      for(let i=0;i<pasted.length;i++)for(let j=0;j<pasted[i].length;j++){
        const target=rows[startRow+i]?.querySelectorAll('input,select,textarea')[startCol+j];if(!target){status('粘贴区域超出当前表格，未写入。',true);return;}
        const spec=target.dataset.ls?{type:'number',max:10}:book.specs[target.dataset.sheet][target.dataset.cell],v=pasted[i][j];
        if(spec.type==='number'&&v!==''&&(!/^\d+$/.test(v)||Number(v)>spec.max)){status('粘贴分数必须为范围内的整数，未写入。',true);return;}
        if(spec.options&&!spec.options.includes(v)){status('粘贴内容包含无效选项，未写入。',true);return;}
        writes.push([target,v]);
      }
      writes.forEach(([target,v])=>{target.value=v;target.dispatchEvent(new Event('input'));});
    });
    window.openClassroomRecords=async(tab='roster')=>{viewTerm=window.classroomTermView?.id||viewTerm;await loadTerm();selected=tab==='tests'?'unit':tab;const g=document.getElementById('grid');lessonFromBoard=g?.dataset.lessonReady==='true'&&cur()?.lesson!==undefined&&cur()?.lesson!==''?Number(cur().lesson):null;app.hidden=false;localizeShell();const name=cur()?.excelClass||'9A';syncClassOptions(name);await load(name);};
  }
  if(window.classroomConnection)start();else window.addEventListener('classroom-ready',start,{once:true});
})();
