-- Dynamic Knockout v1: exam-style bounded procedural questions.
-- Deliberately isolated from the three permanent question banks.
BEGIN;
CREATE OR REPLACE FUNCTION public._knockout_v2_templates()
RETURNS TABLE(template_id text, subject_code text, difficulty text, topic_code text, estimated_seconds integer)
LANGUAGE sql IMMUTABLE SET search_path=pg_catalog AS $$
 VALUES
('cancel_product','SM','easy','SM-CAL-001',4),
('percent_eighth','SM','easy','SM-CAL-002',4),
('square_root_sum','SM','easy','SM-ROOT-001',4),
('difference_squares','SM','easy','SM-ROOT-001',4),
('operator_chain','SM','easy','SM-CAL-001',4),
('fraction_cancel','SM','medium','SM-CAL-002',7),
('fraction_difference','SM','medium','SM-CAL-002',7),
('approximation','SM','medium','SM-CAL-001',7),
('series_diff','SM','medium','SM-SER-001',7),
('missing_factor','SM','medium','SM-CAL-001',7),
('combined_percents','SM','hard','SM-CAL-002',9),
('identity_fraction','SM','hard','SM-ROOT-001',9),
('series_double','SM','hard','SM-SER-001',9),
('root_bodmas','SM','hard','SM-ROOT-001',9),
('reverse_fraction','SM','hard','SM-CAL-002',9),
('cost_price','QA','easy','QA-ARI-008',4),
('ratio_share','QA','easy','QA-ARI-006',4),
('average_missing','QA','easy','QA-ARI-007',4),
('si_double','QA','easy','QA-ARI-009',4),
('train_pole','QA','easy','QA-ARI-012',4),
('age_ratio','QA','easy','QA-ARI-016',4),
('hcf_lcm','QA','medium','QA-ARI-003',7),
('net_percent','QA','medium','QA-ARI-005',7),
('time_work','QA','medium','QA-ARI-010',7),
('pipes','QA','medium','QA-ARI-011',7),
('algebra_identity','QA','medium','QA-ALG-001',7),
('triangles','QA','medium','QA-GEO-002',7),
('mixture','QA','medium','QA-ARI-014',7),
('boats','QA','medium','QA-ARI-013',7),
('reverse_percent','QA','hard','QA-ARI-005',9),
('efficiency','QA','hard','QA-ARI-010',9),
('ci_difference','QA','hard','QA-ARI-009',9),
('discount_profit','QA','hard','QA-ARI-008',9),
('polynomial_remainder','QA','hard','QA-ALG-004',9),
('volume_scaling','QA','hard','QA-GEO-006',9),
('speed_equal_distance','QA','hard','QA-ARI-012',9),
('direction_triple','VR','easy','VR-LOG-001',4),
('ranking_total','VR','easy','VR-VER-004',4),
('calendar_offset','VR','easy','VR-VER-003',4),
('number_analogy','VR','easy','VR-VER-001',4),
('set_count','VR','medium','VR-VER-005',7),
('rank_swap','VR','medium','VR-VER-004',7),
('operator_substitute','VR','medium','VR-LOG-003',7),
('clock_angle','VR','medium','VR-LOG-001',7),
('direction_three','VR','hard','VR-LOG-001',9),
('rank_between','VR','hard','VR-VER-004',9),
('three_sets','VR','hard','VR-VER-005',9),
('coded_shift','VR','hard','VR-VER-002',9)
$$;

CREATE OR REPLACE FUNCTION public._knockout_v2_question(p_template text,p_seed text)
RETURNS jsonb LANGUAGE plpgsql IMMUTABLE SET search_path=public,pg_catalog AS $$
DECLARE
 h bytea := decode(md5(p_seed||':'||p_template),'hex');
 a integer := get_byte(h,0)*256+get_byte(h,1);
 b integer := get_byte(h,2)*256+get_byte(h,3);
 c integer := get_byte(h,4)*256+get_byte(h,5);
 d integer := get_byte(h,6)*256+get_byte(h,7);
 x integer; y integer; z integer; w integer;
 answer numeric; wrong numeric[]; correct_text text; raw_options text[];
 q_en text; q_hi text; ex_en text; ex_hi text;
 word text; alphabet constant text := 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
 opts jsonb; correct_letter text; v_meta record;
BEGIN
 SELECT * INTO STRICT v_meta FROM public._knockout_v2_templates() t WHERE t.template_id=p_template;
 CASE p_template
WHEN 'cancel_product' THEN
x:=6+a%15; y:=3+b%7; z:=2+c%5;
 q_en := format('%s × %s ÷ %s = ?',x*z,y,z); q_hi := format('%s × %s ÷ %s = ?',x*z,y,z); answer := (x*y); wrong := ARRAY[x*y+z,x*y-y,x*y+y]::numeric[]; ex_en := format('Cancel %s first; %s × %s.',z,x,y); ex_hi := format('पहले %s से काटें; %s × %s।',z,x,y);
WHEN 'percent_eighth' THEN
x:= (ARRAY[1,3,5,7])[1+a%4]; y:= 10+b%81;
 q_en := format('%s%% of %s = ?',trim_scale(x*12.5),8*y); q_hi := format('%s%% का मान, संख्या %s में = ?',trim_scale(x*12.5),8*y); answer := (x*y); wrong := ARRAY[(x+1)*y,(x-1)*y,x*y+10]::numeric[]; ex_en := format('Use %s/8: %s × %s.',x,x,y); ex_hi := format('%s/8 का उपयोग करें: %s × %s।',x,x,y);
WHEN 'square_root_sum' THEN
x:=12+a%25; y:=3+b%12;
 q_en := format('√%s + ∛%s = ?',x*x,y*y*y); q_hi := format('√%s + ∛%s = ?',x*x,y*y*y); answer := (x+y); wrong := ARRAY[x-y,x+y+2,x+y-2]::numeric[]; ex_en := format('Roots are %s and %s; add.',x,y); ex_hi := format('मूल %s और %s हैं; जोड़ें।',x,y);
WHEN 'difference_squares' THEN
x:=5*(5+a%10); y:=2+b%7;
 q_en := format('%s² − %s² = ?',x+y,x-y); q_hi := format('%s² − %s² = ?',x+y,x-y); answer := (4*x*y); wrong := ARRAY[2*x*y,4*x*y+2*y,4*x*y-2*y]::numeric[]; ex_en := format('Use (a+b)(a−b) = %s × %s.',2*x,2*y); ex_hi := format('(a+b)(a−b) = %s × %s।',2*x,2*y);
WHEN 'operator_chain' THEN
x:=5+a%14; y:=3+b%9; z:=2+c%6; w:=2+d%12;
 q_en := format('%s ÷ %s × %s + %s = ?',x*z,z,y,w); q_hi := format('%s ÷ %s × %s + %s = ?',x*z,z,y,w); answer := (x*y+w); wrong := ARRAY[x*(y+w),x*y-w,x*y+w+z]::numeric[]; ex_en := format('Divide first: %s × %s + %s.',x,y,w); ex_hi := format('पहले भाग दें: %s × %s + %s।',x,y,w);
WHEN 'fraction_cancel' THEN
x:=2+a%6; y:=3+b%10; z:=5+c%16; w:=4+d%15;
 q_en := format('%s/%s of %s + 3/8 of %s = ?',x,x+2,(x+2)*y,8*w); q_hi := format('%s/%s × %s + 3/8 × %s = ?',x,x+2,(x+2)*y,8*w); answer := (x*y+3*w); wrong := ARRAY[x*y+w,x*y+8*w,x*y-3*w]::numeric[]; ex_en := format('Cancel denominators: %s + %s.',x*y,3*w); ex_hi := format('हर काटें: %s + %s।',x*y,3*w);
WHEN 'fraction_difference' THEN
x:=3+a%10; y:=2+b%9;
 q_en := format('%s/12 + %s/18 − 1/9 = ?; find the numerator when written over 36.',x,y); q_hi := format('%s/12 + %s/18 − 1/9 को 36 हर में लिखने पर अंश क्या है?',x,y); answer := (3*x+2*y-4); wrong := ARRAY[3*x+2*y+4,2*x+3*y-4,3*x+2*y-2]::numeric[]; ex_en := format('With denominator 36: %s + %s − 4.',3*x,2*y); ex_hi := format('36 हर पर: %s + %s − 4।',3*x,2*y);
WHEN 'approximation' THEN
x:=10*(3+a%8); y:=2+b%6; z:=10*(2+c%6); x:=z*(2+a%6);
 q_en := format('Round each number to nearest integer: %s × %s ÷ %s ≈ ?',trim_scale(x-0.02),trim_scale(y+0.01),trim_scale(z-0.01)); q_hi := format('प्रत्येक संख्या को निकटतम पूर्णांक तक पूर्णांकित करें: %s × %s ÷ %s ≈ ?',trim_scale(x-0.02),trim_scale(y+0.01),trim_scale(z-0.01)); answer := (round(x*y::numeric/z,2)); wrong := ARRAY[round(x*y::numeric/z,2)+1,round(x*y::numeric/z,2)+2,round(x*y::numeric/z,2)+3]::numeric[]; ex_en := format('Round to %s × %s ÷ %s; answer to two decimal places.',x,y,z); ex_hi := format('%s × %s ÷ %s; उत्तर दो दशमलव स्थान तक।',x,y,z);
WHEN 'series_diff' THEN
x:=3+a%15; y:=3+b%9; z:=1+c%5;
 q_en := format('%s, %s, %s, %s, %s, ? (differences grow by a constant)',x,x+y,x+2*y+z,x+3*y+3*z,x+4*y+6*z); q_hi := format('%s, %s, %s, %s, %s, ? (अंतर समान दर से बढ़ते हैं)',x,x+y,x+2*y+z,x+3*y+3*z,x+4*y+6*z); answer := (x+5*y+10*z); wrong := ARRAY[x+5*y+6*z,x+5*y+9*z,x+5*y+11*z]::numeric[]; ex_en := format('Differences start at %s and increase by %s.',y,z); ex_hi := format('अंतर %s से शुरू होकर %s बढ़ते हैं।',y,z);
WHEN 'missing_factor' THEN
x:=4+a%13; y:=4+b%14; z:=2+c%5;
 q_en := format('? × %s = %s%% of %s',y,25,4*x*y); q_hi := format('? × %s = %s%% × %s',y,25,4*x*y); answer := (x); wrong := ARRAY[x+y,4*x,x+z]::numeric[]; ex_en := format('25%% = 1/4; divide by %s.',y); ex_hi := format('25%% = 1/4; %s से भाग दें।',y);
WHEN 'combined_percents' THEN
x:=10+a%40; y:=8+b%30; z:=2+c%6;
 q_en := format('(37.5%% of %s + 25%% of %s) ÷ %s = ?',8*x*z,4*y*z,z); q_hi := format('(37.5%% × %s + 25%% × %s) ÷ %s = ?',8*x*z,4*y*z,z); answer := (3*x+y); wrong := ARRAY[3*x+2*y,5*x+y,3*x+y+z]::numeric[]; ex_en := format('37.5%% = 3/8, 25%% = 1/4; cancel %s. Then %s + %s.',z,3*x,y); ex_hi := format('37.5%% = 3/8, 25%% = 1/4; %s काटें। फिर %s + %s।',z,3*x,y);
WHEN 'identity_fraction' THEN
x:=5*(4+a%9); y:=2+b%7; z:=2+c%5;
 q_en := format('(%s² − %s²) ÷ %s = ?',x+y*z,x-y*z,2*z); q_hi := format('(%s² − %s²) ÷ %s = ?',x+y*z,x-y*z,2*z); answer := (2*x*y); wrong := ARRAY[x*y,2*x*y+y,2*x*y-y]::numeric[]; ex_en := format('Difference of squares: %s × %s ÷ %s.',2*x,2*y*z,2*z); ex_hi := format('वर्गों का अंतर: %s × %s ÷ %s।',2*x,2*y*z,2*z);
WHEN 'series_double' THEN
x:=3+a%15; y:=1+b%9;
 q_en := format('%s, %s, %s, %s, %s, ? (same operation at each step)',x,2*x+y,4*x+3*y,8*x+7*y,16*x+15*y); q_hi := format('%s, %s, %s, %s, %s, ? (हर चरण में समान क्रिया)',x,2*x+y,4*x+3*y,8*x+7*y,16*x+15*y); answer := (32*x+31*y); wrong := ARRAY[32*x+30*y,32*x+32*y,16*x+31*y]::numeric[]; ex_en := format('Multiply by 2, then add %s.',y); ex_hi := format('2 से गुणा, फिर %s जोड़ें।',y);
WHEN 'root_bodmas' THEN
x:=15+a%24; y:=3+b%8; z:=2+c%6; w:=4+d%9;
 q_en := format('(√%s + ∛%s) × %s − %s² = ?',x*x,y*y*y,z,w); q_hi := format('(√%s + ∛%s) × %s − %s² = ?',x*x,y*y*y,z,w); answer := ((x+y)*z-w*w); wrong := ARRAY[x+y*z-w*w,(x+y)*z-w,(x+y)*z+w*w]::numeric[]; ex_en := format('Evaluate roots: (%s + %s) × %s − %s².',x,y,z,w); ex_hi := format('मूल निकालें: (%s + %s) × %s − %s²।',x,y,z,w);
WHEN 'reverse_fraction' THEN
x:=8+a%30; y:=3+b%8;
 q_en := format('5/8 of a number plus 1/4 of that number equals %s. Find the number.',7*x*y); q_hi := format('एक संख्या का 5/8 और 1/4 मिलकर %s है। संख्या क्या है?',7*x*y); answer := (8*x*y); wrong := ARRAY[7*x*y,6*x*y,9*x*y]::numeric[]; ex_en := format('5/8 + 1/4 = 7/8; multiply %s by 8/7.',7*x*y); ex_hi := format('5/8 + 1/4 = 7/8; %s को 8/7 से गुणा करें।',7*x*y);
WHEN 'cost_price' THEN
x:=100*(2+a%35); y:=(ARRAY[10,20,25,50])[1+b%4];
 q_en := format('An article sells for ₹%s at %s%% profit. Find cost price (₹).',x*(100+y)/100,y); q_hi := format('एक वस्तु ₹%s में %s%% लाभ पर बिकी। क्रय मूल्य (₹) ज्ञात करें।',x*(100+y)/100,y); answer := (x); wrong := ARRAY[x*(100+y)/100,x-x*y/100,x+x*y/100]::numeric[]; ex_en := format('Selling price = cost price × %s/100.',100+y); ex_hi := format('विक्रय मूल्य = क्रय मूल्य × %s/100।',100+y);
WHEN 'ratio_share' THEN
x:=2+a%5; y:=3+b%6; z:=5*(4+c%20);
 q_en := format('Divide ₹%s in ratio %s:%s. Find first share (₹).',(x+y)*z,x,y); q_hi := format('₹%s को %s:%s में बाँटें। पहला भाग (₹) क्या है?',(x+y)*z,x,y); answer := (x*z); wrong := ARRAY[y*z,(x+y)*z,(x+1)*z]::numeric[]; ex_en := format('One part is %s; multiply by %s.',z,x); ex_hi := format('एक भाग %s है; %s से गुणा करें।',z,x);
WHEN 'average_missing' THEN
x:=4+a%8; y:=15+b%30; z:=2+c%8;
 q_en := format('The mean of %s numbers is %s. The sum of the other numbers is %s. Find the missing number.',x,y,x*y-(y+z)); q_hi := format('%s संख्याओं का औसत %s है। शेष संख्याओं का योग %s है। लुप्त संख्या ज्ञात करें।',x,y,x*y-(y+z)); answer := (y+z); wrong := ARRAY[y,y-z,y+2*z]::numeric[]; ex_en := format('Total %s; subtract %s.',x*y,x*y-(y+z)); ex_hi := format('कुल %s; %s घटाएँ।',x*y,x*y-(y+z));
WHEN 'si_double' THEN
x:=(ARRAY[4,5,8,10,20])[1+a%5];
 q_en := format('A sum doubles in %s years at simple interest. Find annual rate (%%).',x); q_hi := format('साधारण ब्याज पर राशि %s वर्षों में दोगुनी होती है। वार्षिक दर (%%) क्या है?',x); answer := (100::numeric/x); wrong := ARRAY[200::numeric/x,50::numeric/x,100::numeric/x+5]::numeric[]; ex_en := format('100%% interest in %s years.',x); ex_hi := format('%s वर्षों में 100%% ब्याज।',x);
WHEN 'train_pole' THEN
x:=5*(3+a%8); y:=4+b%14;
 q_en := format('A %s m train travels at %s km/h. Time to cross a pole (s)?',x*y,x*18/5); q_hi := format('%s मीटर लंबी रेलगाड़ी %s किमी/घंटा से चलती है। खंभा पार करने का समय (सेकंड)?',x*y,x*18/5); answer := (y); wrong := ARRAY[y+2,y-2,y*2]::numeric[]; ex_en := format('Speed = %s m/s; divide length by speed.',x); ex_hi := format('गति = %s मी/से; लंबाई को गति से भाग दें।',x);
WHEN 'age_ratio' THEN
x:=2+a%5; y:=x+1+b%5; z:=3+c%8;
 q_en := format('Ages A:B = %s:%s; difference %s years. Find A’s age.',x,y,(y-x)*z); q_hi := format('आयु A:B = %s:%s; अंतर %s वर्ष। A की आयु ज्ञात करें।',x,y,(y-x)*z); answer := (x*z); wrong := ARRAY[y*z,(y-x)*z,(x+1)*z]::numeric[]; ex_en := format('One part = %s years; A has %s parts.',z,x); ex_hi := format('एक भाग = %s वर्ष; A के %s भाग हैं।',z,x);
WHEN 'hcf_lcm' THEN
x:=2+a%12; y:=2+b%9; z:=y+1;
 q_en := format('HCF = %s, LCM = %s, one number = %s. Find the other.',x,x*y*z,x*y); q_hi := format('म.स. = %s, ल.स. = %s, एक संख्या = %s। दूसरी संख्या ज्ञात करें।',x,x*y*z,x*y); answer := (x*z); wrong := ARRAY[x*y,x*y*z,x*(z+1)]::numeric[]; ex_en := format('Product = HCF × LCM; divide by %s.',x*y); ex_hi := format('गुणनफल = म.स. × ल.स.; %s से भाग दें।',x*y);
WHEN 'net_percent' THEN
x:=(ARRAY[10,20,25,40,50])[1+a%5]; y:=(ARRAY[5,10,15,20])[1+b%4];
 q_en := format('Price rises %s%%, then falls %s%%. Net signed change (%%; negative = decrease)?',x,y); q_hi := format('मूल्य %s%% बढ़ा, फिर %s%% घटा। शुद्ध परिवर्तन (%%; ऋणात्मक = कमी)?',x,y); answer := (x-y-x*y/100.0); wrong := ARRAY[x-y,x-y+x*y/100.0,x+y]::numeric[]; ex_en := format('Net = %s − %s − (%s × %s)/100.',x,y,x,y); ex_hi := format('शुद्ध = %s − %s − (%s × %s)/100।',x,y,x,y);
WHEN 'time_work' THEN
x:=3+a%16; y:=(ARRAY[2,3,4])[1+b%3];
 q_en := format('A finishes in %s days, B in %s days. Together (days)?',x*(y+1),x*(y+1)*y); q_hi := format('A %s दिन में, B %s दिन में काम करता है। साथ में कितने दिन?',x*(y+1),x*(y+1)*y); answer := (x*y); wrong := ARRAY[x*(y+1),x*y+1,x*y-1]::numeric[]; ex_en := format('Combined rate = 1/%s + 1/%s; invert.',x*(y+1),x*(y+1)*y); ex_hi := format('संयुक्त दर = 1/%s + 1/%s; व्युत्क्रम लें।',x*(y+1),x*(y+1)*y);
WHEN 'pipes' THEN
x:=3+a%10; y:=2+b%3;
 q_en := format('A pipe fills in %s h; a drain empties in %s h. Net fill time (h)?',x*(y-1),x*y); q_hi := format('एक पाइप %s घंटे में भरता है; निकास %s घंटे में खाली करता है। भरने का समय (घंटे)?',x*(y-1),x*y); answer := (x*y*(y-1)); wrong := ARRAY[x*y,x*(y-1),x*y*(y-1)+x]::numeric[]; ex_en := format('Net rate = 1/%s − 1/%s; invert.',x*(y-1),x*y); ex_hi := format('शुद्ध दर = 1/%s − 1/%s; व्युत्क्रम लें।',x*(y-1),x*y);
WHEN 'algebra_identity' THEN
x:=3+a%13;
 q_en := format('If x + 1/x = %s, find x² + 1/x².',x); q_hi := format('यदि x + 1/x = %s, तो x² + 1/x² ज्ञात करें।',x); answer := (x*x-2); wrong := ARRAY[x*x,x*x+2,x*x-1]::numeric[]; ex_en := format('Square the given value and subtract 2: %s² − 2.',x); ex_hi := format('दिए मान का वर्ग लेकर 2 घटाएँ: %s² − 2।',x);
WHEN 'triangles' THEN
x:=2+a%5; y:=x+1+b%4; z:=3+c%10;
 q_en := format('Similar triangles have area ratio %s:%s. Smaller perimeter %s cm. Larger perimeter (cm)?',x*x,y*y,x*z); q_hi := format('समरूप त्रिभुजों के क्षेत्रफल का अनुपात %s:%s है। छोटा परिमाप %s सेमी। बड़ा परिमाप (सेमी)?',x*x,y*y,x*z); answer := (y*z); wrong := ARRAY[x*z,y*z+z,y*z-z]::numeric[]; ex_en := format('Perimeters are in ratio %s:%s.',x,y); ex_hi := format('परिमापों का अनुपात %s:%s है।',x,y);
WHEN 'mixture' THEN
x:=2+a%6; y:=3+b%7; z:=2+c%10;
 q_en := format('Milk:water = %s:%s in %s L. How much water (L)?',x,y,(x+y)*z); q_hi := format('%s:%s के अनुपात में दूध:पानी, कुल %s लीटर। पानी (लीटर)?',x,y,(x+y)*z); answer := (y*z); wrong := ARRAY[x*z,(x+y)*z,(y+1)*z]::numeric[]; ex_en := format('One part = %s L; water has %s parts.',z,y); ex_hi := format('एक भाग = %s लीटर; पानी के %s भाग।',z,y);
WHEN 'boats' THEN
x:=8+a%20; y:=2+b%6;
 q_en := format('Downstream speed %s km/h; upstream %s km/h. Still-water speed (km/h)?',x+y,x-y); q_hi := format('अनुप्रवाह गति %s किमी/घंटा; प्रतिप्रवाह %s किमी/घंटा। शांत जल में गति?',x+y,x-y); answer := (x); wrong := ARRAY[y,x+y,x-y]::numeric[]; ex_en := format('Average the two speeds: (%s + %s)/2.',x+y,x-y); ex_hi := format('दोनों गतियों का औसत: (%s + %s)/2।',x+y,x-y);
WHEN 'reverse_percent' THEN
x:=(ARRAY[20,50,60,75])[1+a%5];
 q_en := format('A price falls %s%%. What percentage increase on the reduced price restores it?',x); q_hi := format('मूल्य %s%% घटता है। घटे मूल्य में कितने प्रतिशत वृद्धि से मूल मूल्य लौटेगा?',x); answer := (round(100*x::numeric/(100-x),2)); wrong := ARRAY[x,100-x,round(100*x::numeric/(100-x),2)+5]::numeric[]; ex_en := format('Use %s/(100−%s) × 100, rounded to two decimals.',x,x); ex_hi := format('%s/(100−%s) × 100, दो दशमलव तक।',x,x);
WHEN 'efficiency' THEN
x:=(ARRAY[25,50,100])[1+a%3]; y:=4*(2+b%7);
 q_en := format('A is %s%% more efficient than B. Together they finish in %s days. B alone (days)?',x,y); q_hi := format('A, B से %s%% अधिक दक्ष है। दोनों %s दिन में काम करते हैं। B अकेला कितने दिन?',x,y); answer := (y*(200+x)/100); wrong := ARRAY[y*(100+x)/100,2*y,y*(200+x)/100+y]::numeric[]; ex_en := format('Total efficiency in B units = %s/100; multiply %s.',200+x,y); ex_hi := format('B की इकाई में कुल दक्षता = %s/100; %s से गुणा करें।',200+x,y);
WHEN 'ci_difference' THEN
x:=1000*(2+a%12); y:=(ARRAY[10,20,30])[1+b%3];
 q_en := format('On ₹%s at %s%% p.a., find CI minus SI for two years (₹), annual compounding.',x,y); q_hi := format('₹%s पर %s%% वार्षिक दर से दो वर्षों के चक्रवृद्धि और साधारण ब्याज का अंतर (₹) ज्ञात करें।',x,y); answer := (x*y*y/10000); wrong := ARRAY[x*y/100,2*x*y*y/10000,x*y*y/10000+10]::numeric[]; ex_en := format('Difference = P(r/100)² = %s × (%s/100)².',x,y); ex_hi := format('अंतर = P(r/100)² = %s × (%s/100)²।',x,y);
WHEN 'discount_profit' THEN
x:=(ARRAY[20,25,40,50])[1+a%4]; y:=(ARRAY[10,20,25])[1+b%3];
 q_en := format('Marked price is %s%% above cost. Discount %s%%. Net signed profit %% (negative = loss)?',x,y); q_hi := format('अंकित मूल्य लागत से %s%% अधिक है। छूट %s%%। शुद्ध लाभ %% (ऋणात्मक = हानि)?',x,y); answer := (x-y-x*y/100.0); wrong := ARRAY[x-y,x-y+x*y/100.0,x+y]::numeric[]; ex_en := format('Multiplier = (1+%s/100)(1−%s/100).',x,y); ex_hi := format('गुणक = (1+%s/100)(1−%s/100)।',x,y);
WHEN 'polynomial_remainder' THEN
x:=2+a%7; y:=2+b%8; z:=2+c%10;
 q_en := format('Find the remainder when x² + %sx − %s is divided by x − %s.',y,z,x); q_hi := format('x² + %sx − %s को x − %s से भाग देने पर शेषफल क्या होगा?',y,z,x); answer := (x*x+y*x-z); wrong := ARRAY[x*x+y*x+z,x*x-y*x-z,y*x-z]::numeric[]; ex_en := format('Remainder theorem: substitute x=%s.',x); ex_hi := format('शेषफल प्रमेय: x=%s रखें।',x);
WHEN 'volume_scaling' THEN
x:=(ARRAY[10,20,25,50])[1+a%4];
 q_en := format('A cube’s edge increases by %s%%. Find volume increase (%%), rounded to 2 decimals.',x); q_hi := format('घन की भुजा %s%% बढ़ती है। आयतन वृद्धि (%%), दो दशमलव तक ज्ञात करें।',x); answer := (round(100*((1+x/100.0)^3-1),2)); wrong := ARRAY[3*x,2*x+x*x/100.0,x*x/100.0]::numeric[]; ex_en := format('Volume scales as (1+%s/100)³.',x); ex_hi := format('आयतन (1+%s/100)³ के अनुपात में बदलता है।',x);
WHEN 'speed_equal_distance' THEN
x:=5*(2+a%8); y:=(ARRAY[2,3,4])[1+b%3];
 q_en := format('Equal distances are covered at %s and %s km/h. Average speed (km/h)?',x*(y+1),x*(y+1)*y); q_hi := format('समान दूरियाँ %s और %s किमी/घंटा से तय की गईं। औसत गति (किमी/घंटा)?',x*(y+1),x*(y+1)*y); answer := (2*x*y); wrong := ARRAY[x*(y+1),x*(y+1)*(y+1)/2.0,x*y]::numeric[]; ex_en := format('For equal distances use 2ab/(a+b): a=%s, b=%s.',x*(y+1),x*(y+1)*y); ex_hi := format('समान दूरी के लिए 2ab/(a+b): a=%s, b=%s।',x*(y+1),x*(y+1)*y);
WHEN 'direction_triple' THEN
x:=2+a%12;
 q_en := format('Walk %s m north, then %s m east. Shortest distance from start (m)?',3*x,4*x); q_hi := format('%s मीटर उत्तर, फिर %s मीटर पूर्व चले। प्रारंभ से न्यूनतम दूरी (मीटर)?',3*x,4*x); answer := (5*x); wrong := ARRAY[7*x,4*x,6*x]::numeric[]; ex_en := format('Use the 3:4:5 right triangle, scaled by %s.',x); ex_hi := format('3:4:5 समकोण त्रिभुज, गुणक %s।',x);
WHEN 'ranking_total' THEN
x:=6+a%25; y:=7+b%25;
 q_en := format('A is at position %s from the left and %s from the right. Total people?',x,y); q_hi := format('A बाएँ से %sवें और दाएँ से %sवें स्थान पर है। कुल व्यक्ति?',x,y); answer := (x+y-1); wrong := ARRAY[x+y,x+y-2,x+y+1]::numeric[]; ex_en := format('Total = %s + %s − 1.',x,y); ex_hi := format('कुल = %s + %s − 1।',x,y);
WHEN 'calendar_offset' THEN
x:=1+a%6; y:=15+b%80;
 q_en := format('If today has weekday number %s (Monday=1, Sunday=7), what number is the day after %s days?',x,y); q_hi := format('यदि आज का वार क्रमांक %s है (सोमवार=1, रविवार=7), %s दिन बाद वार क्रमांक क्या होगा?',x,y); answer := ((x-1+y)%7+1); wrong := ARRAY[(x+y)%7+1,(x-2+y)%7+1,(x+1+y)%7+1]::numeric[]; ex_en := format('Add %s modulo 7 to weekday %s.',y,x); ex_hi := format('%s को 7 के शेष के अनुसार वार %s में जोड़ें।',y,x);
WHEN 'number_analogy' THEN
x:=3+a%12; y:=x+1+b%6;
 q_en := format('Using n²+1 as the rule: %s : %s :: %s : ?',x,x*x+1,y); q_hi := format('नियम n²+1 है: %s : %s :: %s : ?',x,x*x+1,y); answer := (y*y+1); wrong := ARRAY[y*y,y*y-1,y*y+y]::numeric[]; ex_en := format('Apply %s² + 1.',y); ex_hi := format('%s² + 1 लागू करें।',y);
WHEN 'set_count' THEN
x:=10+a%30; y:=8+b%20; z:=4+c%10; w:=3+d%15;
 q_en := format('Of %s students, %s study A, %s study B, %s both. How many study neither?',x+y+z+w,x+z,y+z,z); q_hi := format('%s छात्रों में %s A पढ़ते हैं, %s B, %s दोनों। कोई भी नहीं पढ़ने वाले कितने?',x+y+z+w,x+z,y+z,z); answer := (w); wrong := ARRAY[w+z,w+2*z,w+1]::numeric[]; ex_en := format('Neither = total − A − B + both = %s.',w); ex_hi := format('कोई नहीं = कुल − A − B + दोनों = %s।',w);
WHEN 'rank_swap' THEN
x:=5+a%20; y:=x+2+b%14; z:=y+4+c%18;
 q_en := format('In a row of %s people, A is %s from left and B is %s from left. After they exchange places, A’s rank from right?',z,x,y); q_hi := format('%s व्यक्तियों की पंक्ति में A बाएँ से %s और B बाएँ से %s है। स्थान बदलने पर A दाएँ से कौन से क्रम पर?',z,x,y); answer := (z-y+1); wrong := ARRAY[z-x+1,z-y,z-y+2]::numeric[]; ex_en := format('After swap A occupies B’s rank: %s − %s + 1.',z,y); ex_hi := format('बदलने पर A का स्थान B का है: %s − %s + 1।',z,y);
WHEN 'operator_substitute' THEN
x:=3+a%9; y:=2+b%8; z:=4+c%12;
 q_en := format('If + means × and − means +, evaluate %s + %s − %s using standard precedence after substitution.',x,y,z); q_hi := format('यदि + का अर्थ × और − का अर्थ + है, तो चिह्न बदलकर मानक क्रम से %s + %s − %s हल करें।',x,y,z); answer := (x*y+z); wrong := ARRAY[(x+y)*z,x*y-z,x+y+z]::numeric[]; ex_en := format('Replace operators: %s × %s + %s.',x,y,z); ex_hi := format('चिह्न बदलें: %s × %s + %s।',x,y,z);
WHEN 'clock_angle' THEN
x:=1+a%11; y:=(ARRAY[0,10,20,30,40,50])[1+b%6];
 q_en := format('Smaller angle between clock hands at %s:%s (degrees)?',x,lpad(y::text,2,'0')); q_hi := format('%s:%s बजे घड़ी की सुइयों के बीच छोटा कोण (डिग्री)?',x,lpad(y::text,2,'0')); answer := (least(abs(30*x-5.5*y),360-abs(30*x-5.5*y))); wrong := ARRAY[abs(30*x-6*y),least(abs(30*x-5.5*y),360-abs(30*x-5.5*y))+5,least(abs(30*x-5.5*y),360-abs(30*x-5.5*y))+10]::numeric[]; ex_en := format('Compute |30×%s − 5.5×%s|; take smaller arc.',x,y); ex_hi := format('|30×%s − 5.5×%s| निकालें; छोटा कोण लें।',x,y);
WHEN 'direction_three' THEN
x:=2+a%10; y:=3+b%10;
 q_en := format('Walk %s m north, %s m east, then %s m south. Shortest distance (m)?',3*x+y,4*x,y); q_hi := format('%s मीटर उत्तर, %s मीटर पूर्व, फिर %s मीटर दक्षिण। न्यूनतम दूरी (मीटर)?',3*x+y,4*x,y); answer := (5*x); wrong := ARRAY[7*x,4*x,5*x+y]::numeric[]; ex_en := format('Net north %s m, east %s m; use Pythagoras.',3*x,4*x); ex_hi := format('शुद्ध उत्तर %s मीटर, पूर्व %s मीटर; पाइथागोरस लगाएँ।',3*x,4*x);
WHEN 'rank_between' THEN
x:=5+a%20; y:=4+b%16; z:=x+y+5+c%15;
 q_en := format('In a row of %s, A is %s from left and B is %s from right. How many stand between them?',z,x,y); q_hi := format('%s की पंक्ति में A बाएँ से %s और B दाएँ से %s है। दोनों के बीच कितने?',z,x,y); answer := (z-x-y); wrong := ARRAY[z-x-y+1,z-x-y-1,z-x-y+2]::numeric[]; ex_en := format('B’s left rank = %s − %s + 1; subtract A’s rank and 1.',z,y); ex_hi := format('B का बायाँ क्रम = %s − %s + 1; A का क्रम और 1 घटाएँ।',z,y);
WHEN 'three_sets' THEN
x:=10+a%20; y:=8+b%20; z:=7+c%20; w:=3+d%7;
 q_en := format('%s study A, %s B, %s C. Each pair overlaps in %s students, and no one studies all three. How many study at least one?',x+2*w,y+2*w,z+2*w,w); q_hi := format('%s A, %s B, %s C पढ़ते हैं। हर दो समूहों में %s समान छात्र हैं, तीनों में कोई नहीं। कम से कम एक पढ़ने वाले कितने?',x+2*w,y+2*w,z+2*w,w); answer := (x+y+z+3*w); wrong := ARRAY[x+y+z+6*w,x+y+z+4*w,x+y+z+2*w]::numeric[]; ex_en := format('Sum the three counts and subtract 3 × %s.',w); ex_hi := format('तीनों का योग लेकर 3 × %s घटाएँ।',w);
WHEN 'coded_shift' THEN
word := (ARRAY['BANK','LOAN','MATH','RAIL','EXAM','CODE','TIME','RATE','WORK','CASH','FUND','DATA','BOOK','NOTE','RANK','QUIZ'])[1+a%16]; x:=2+b%5;
 q_en := format('Shift each letter of %s forward by %s (wrap Z to A). Code?',word,x); q_hi := format('%s के प्रत्येक अक्षर को %s स्थान आगे बढ़ाएँ (Z के बाद A)। कूट?',word,x); correct_text := translate(word,alphabet,substr(alphabet,x+1)||left(alphabet,x)); raw_options := ARRAY[translate(word,alphabet,substr(alphabet,x)||left(alphabet,x-1)),translate(word,alphabet,substr(alphabet,x+2)||left(alphabet,x+1)),translate(word,alphabet,right(alphabet,x)||left(alphabet,26-x))]::text[]; ex_en := format('Shift each alphabet position by +%s modulo 26.',x); ex_hi := format('हर अक्षर को +%s स्थान, 26 के चक्र में बढ़ाएँ।',x);
 ELSE RAISE EXCEPTION 'Unknown Knockout template';
 END CASE;
 IF correct_text IS NULL THEN
   IF answer IS NULL THEN RAISE EXCEPTION 'Missing numeric answer'; END IF;
   correct_text := trim_scale(answer)::text;
   SELECT array_agg(trim_scale(s.n)::text ORDER BY s.rank) INTO raw_options
   FROM (
     SELECT n,min(ord) AS rank FROM unnest(COALESCE(wrong,ARRAY[]::numeric[]) ||
         ARRAY[answer+1,answer-1,answer+2,answer-2,answer+3,answer+5,answer+10]) WITH ORDINALITY AS u(n,ord)
     WHERE n IS NOT NULL AND n<>answer
       AND (answer<0 OR n>=0 OR p_template IN ('net_percent','discount_profit','root_bodmas','polynomial_remainder'))
     GROUP BY n ORDER BY min(ord) LIMIT 3
   ) s;
 END IF;
 raw_options := array_append(raw_options,correct_text);
 IF cardinality(raw_options)<>4 OR (SELECT count(DISTINCT v) FROM unnest(raw_options) v)<>4
    OR q_en IS NULL OR q_hi IS NULL OR ex_en IS NULL OR ex_hi IS NULL THEN
   RAISE EXCEPTION 'Invalid question for %',p_template;
 END IF;
 SELECT jsonb_agg(jsonb_build_object('letter',o.letter,'text_en',o.v,'text_hi',o.v) ORDER BY o.letter),
        max(o.letter) FILTER(WHERE o.v=correct_text)
 INTO opts,correct_letter FROM (
   SELECT v,substr('ABCD',row_number() OVER(ORDER BY md5(p_seed||':option:'||v),v)::integer,1) AS letter
   FROM unnest(raw_options) AS u(v)
 ) o;
 RETURN jsonb_build_object('template',p_template,'subject',v_meta.subject_code,'topic',v_meta.topic_code,
    'category',v_meta.subject_code||' · '||v_meta.topic_code||' · '||replace(p_template,'_',' '),
    'difficulty',v_meta.difficulty,'estimated_seconds',v_meta.estimated_seconds,
    'statement_en',q_en,'statement_hi',q_hi,'options_json',opts,'correct_option',correct_letter,
    'explanation_en',ex_en,'explanation_hi',ex_hi,'fingerprint',md5(p_template||':'||q_en));
END;
$$;
REVOKE ALL ON FUNCTION public._knockout_v2_templates() FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public._knockout_v2_question(text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public._knockout_v2_templates(),public._knockout_v2_question(text,text) TO service_role;
COMMIT;
