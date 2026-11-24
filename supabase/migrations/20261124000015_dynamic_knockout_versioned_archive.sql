-- Immutable v3 replay format. No old matches rewritten. No automatic archive job.
BEGIN;
ALTER TABLE public.knockout_v2_match_sets
 ADD COLUMN question_manifest jsonb,
 ADD COLUMN question_fingerprints text[],
 ADD COLUMN snapshot_digest text,
 ADD COLUMN archived_at timestamptz;
ALTER TABLE public.knockout_v2_match_sets
 DROP CONSTRAINT knockout_v2_match_sets_generator_version_check,
 DROP CONSTRAINT knockout_v2_match_sets_questions_check,
 ADD CONSTRAINT knockout_v2_match_sets_generator_version_check CHECK(generator_version IN (1,2,3)),
 ADD CONSTRAINT knockout_v2_match_sets_snapshot_shape_check CHECK(
   (generator_version IN (1,2) AND archived_at IS NULL AND question_manifest IS NULL
     AND jsonb_typeof(questions)='array' AND jsonb_array_length(questions)=15)
   OR
   (generator_version=3 AND question_manifest IS NOT NULL AND jsonb_typeof(question_manifest)='array'
     AND jsonb_array_length(question_manifest)=15 AND question_fingerprints IS NOT NULL
     AND cardinality(question_fingerprints)=15 AND snapshot_digest IS NOT NULL
     AND snapshot_digest ~ '^[0-9a-f]{64}$'
     AND jsonb_typeof(questions)='array'
     AND ((archived_at IS NULL AND jsonb_array_length(questions)=15)
       OR (archived_at IS NOT NULL AND questions='[]'::jsonb)))
 );
CREATE INDEX knockout_v3_archive_candidates_idx ON public.knockout_v2_match_sets(created_at,match_id)
 WHERE generator_version=3 AND archived_at IS NULL;

-- Frozen generator code. Never replace these version-specific definitions in future upgrades.
CREATE OR REPLACE FUNCTION public._knockout_archive_v3_templates()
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
('coded_shift','VR','hard','VR-VER-002',9),
('sm_fraction_percent','SM','easy','SM-CAL-002',4),
('sm_25_shortcut','SM','easy','SM-CAL-001',4),
('sm_square_ending5','SM','easy','SM-ROOT-001',4),
('sm_gp','SM','easy','SM-SER-001',4),
('sm_exact_exponent','SM','medium','SM-ROOT-001',7),
('sm_fraction_lcm','SM','medium','SM-CAL-002',7),
('sm_approx_percent','SM','medium','SM-CAL-001',7),
('sm_missing_divisor','SM','medium','SM-CAL-001',7),
('sm_quad_sum','SM','hard','SM-SER-001',9),
('sm_alternating','SM','hard','SM-SER-001',9),
('sm_root_ratio','SM','hard','SM-ROOT-001',9),
('sm_reverse_percent','SM','hard','SM-CAL-002',9),
('qa_divisibility','QA','easy','QA-ARI-001-S01',4),
('qa_unit_digit','QA','medium','QA-ARI-001',7),
('qa_remainder','QA','easy','QA-ARI-001',4),
('qa_simple_interest','QA','easy','QA-ARI-009',4),
('qa_partnership','QA','medium','QA-ARI-015',7),
('qa_linear','QA','easy','QA-ALG-002',4),
('qa_quadratic_root','QA','medium','QA-ALG-003',7),
('qa_ratio_chain','QA','medium','QA-ARI-006',7),
('qa_average_replace','QA','medium','QA-ARI-007',7),
('qa_angle_ratio','QA','easy','QA-GEO-002',4),
('qa_rectangle','QA','easy','QA-GEO-004',4),
('qa_area_scale','QA','medium','QA-GEO-005',7),
('qa_circle_area','QA','medium','QA-GEO-003',7),
('qa_trig_ratio','QA','medium','QA-TRI-001',7),
('qa_trig_identity','QA','hard','QA-TRI-002',9),
('qa_height_shadow','QA','medium','QA-TRI-003',7),
('qa_di_growth','QA','medium','QA-DI-001',7),
('qa_work_remaining','QA','hard','QA-ARI-010',9),
('qa_mixture_dilute','QA','hard','QA-ARI-014',9),
('qa_ci_amount','QA','hard','QA-ARI-009',9),
('qa_modular','QA','hard','QA-ARI-001',9),
('vr_alphabet_positions','VR','easy','VR-VER-003',4),
('vr_letter_series','VR','medium','VR-VER-003',7),
('vr_relation_chain','VR','medium','VR-LOG-003',7),
('vr_syllogism','VR','medium','VR-LOG-002',7),
('vr_seat_linear','VR','hard','VR-PUZ-001',9),
('vr_blood_relation','VR','medium','VR-LOG-001',7),
('vr_set_only','VR','medium','VR-VER-005',7),
('vr_order_gap','VR','hard','VR-VER-004',9),
('vr_matrix','VR','hard','VR-VER-001',9),
('vr_clock_elapsed','VR','easy','VR-LOG-001',4),
('sm_half_double','SM','easy','SM-CAL-001',4),
('sm_multiply_125','SM','easy','SM-CAL-001',4),
('sm_decimal_scale','SM','easy','SM-CAL-001',4),
('sm_fraction_of_difference','SM','medium','SM-CAL-002',7),
('sm_fraction_of_fraction','SM','medium','SM-CAL-002',7),
('sm_decimal_divide','SM','easy','SM-CAL-001',4),
('sm_percent_thirds','SM','easy','SM-CAL-002',4),
('sm_percent_difference','SM','medium','SM-CAL-002',7),
('sm_approx_sum','SM','medium','SM-CAL-001',7),
('sm_series_squares','SM','medium','SM-SER-001',7),
('sm_series_halving','SM','medium','SM-SER-001',7),
('sm_power_quotient','SM','medium','SM-ROOT-001',7),
('sm_root_product','SM','medium','SM-ROOT-001',7),
('sm_square_sum_identity','SM','hard','SM-ROOT-001',9),
('sm_quad_product','SM','hard','SM-SER-001',9),
('sm_nested_fraction','SM','hard','SM-CAL-002',9),
('sm_percent_equation','SM','hard','SM-CAL-002',9),
('qa_prime_factor_count','QA','medium','QA-ARI-001',7),
('qa_lcm_pair','QA','easy','QA-ARI-003',4),
('qa_hcf_pair','QA','easy','QA-ARI-003',4),
('qa_decimal_fraction','QA','easy','QA-ARI-004',4),
('qa_fraction_comparison','QA','medium','QA-ARI-004',7),
('qa_population_growth','QA','easy','QA-ARI-005',4),
('qa_expenditure_constant','QA','hard','QA-ARI-005',9),
('qa_inverse_workers','QA','medium','QA-ARI-010',7),
('qa_direct_ratio','QA','easy','QA-ARI-006',4),
('qa_weighted_average','QA','medium','QA-ARI-007',7),
('qa_average_removed','QA','medium','QA-ARI-007',7),
('qa_discount_reverse','QA','medium','QA-ARI-008',7),
('qa_successive_discounts','QA','hard','QA-ARI-008',9),
('qa_profit_percent','QA','easy','QA-ARI-008',4),
('qa_si_principal','QA','medium','QA-ARI-009',7),
('qa_work_rate_reverse','QA','hard','QA-ARI-010',9),
('qa_pipes_two_inlets','QA','medium','QA-ARI-011',7),
('qa_relative_train','QA','medium','QA-ARI-012',7),
('qa_train_platform','QA','medium','QA-ARI-012',7),
('qa_boat_stream','QA','easy','QA-ARI-013',4),
('qa_alligation','QA','hard','QA-ARI-014',9),
('qa_partnership_time','QA','hard','QA-ARI-015',9),
('qa_age_future','QA','medium','QA-ARI-016',7),
('qa_simultaneous_sum','QA','medium','QA-ALG-002',7),
('qa_algebra_cubic','QA','hard','QA-ALG-001',9),
('qa_quadratic_discriminant','QA','medium','QA-ALG-003',7),
('qa_polygon_angles','QA','medium','QA-GEO-001',7),
('qa_rhombus_area','QA','easy','QA-GEO-004',4),
('qa_cylinder_volume','QA','medium','QA-GEO-006',7),
('qa_di_share','QA','medium','QA-DI-001',7),
('vr_reverse_rank','VR','easy','VR-VER-004',4),
('vr_mirror_position','VR','easy','VR-VER-003',4),
('vr_number_analogy_cube','VR','medium','VR-VER-001',7),
('vr_classification_square','VR','medium','VR-VER-001',7),
('vr_coded_sum','VR','medium','VR-VER-002',7),
('vr_direction_return','VR','easy','VR-LOG-001',4),
('vr_calendar_back','VR','medium','VR-VER-003',7),
('vr_clock_duration','VR','medium','VR-LOG-001',7),
('vr_set_union','VR','medium','VR-VER-005',7),
('vr_rank_change','VR','hard','VR-VER-004',9),
('vr_operator_reverse','VR','hard','VR-LOG-003',9),
('vr_linear_positions','VR','hard','VR-PUZ-001',9)
$$;

CREATE OR REPLACE FUNCTION public._knockout_archive_v3_question(p_template text,p_seed text)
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
 SELECT * INTO STRICT v_meta FROM public._knockout_archive_v3_templates() t WHERE t.template_id=p_template;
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
x:=5*(5+a%6); y:=2+b%5;
 q_en := format('%s² − %s² = ?',x+y,x-y); q_hi := format('%s² − %s² = ?',x+y,x-y); answer := (4*x*y); wrong := ARRAY[2*x*y,4*x*y+2*y,4*x*y-2*y]::numeric[]; ex_en := format('Use (a+b)(a−b) = %s × %s.',2*x,2*y); ex_hi := format('(a+b)(a−b) = %s × %s।',2*x,2*y);
WHEN 'operator_chain' THEN
x:=5+a%14; y:=3+b%9; z:=2+c%6; w:=2+d%12;
 q_en := format('%s ÷ %s × %s + %s = ?',x*z,z,y,w); q_hi := format('%s ÷ %s × %s + %s = ?',x*z,z,y,w); answer := (x*y+w); wrong := ARRAY[x*(y+w),x*y-w,x*y+w+z]::numeric[]; ex_en := format('Divide first: %s × %s + %s.',x,y,w); ex_hi := format('पहले भाग दें: %s × %s + %s।',x,y,w);
WHEN 'fraction_cancel' THEN
x:=2+a%6; y:=3+b%10; z:=5+c%16; w:=4+d%15;
 q_en := format('%s/%s of %s + 3/8 of %s = ?',x,x+2,(x+2)*y,8*w); q_hi := format('%s/%s × %s + 3/8 × %s = ?',x,x+2,(x+2)*y,8*w); answer := (x*y+3*w); wrong := ARRAY[x*y+w,x*y+8*w,x*y-3*w]::numeric[]; ex_en := format('Cancel denominators: %s + %s.',x*y,3*w); ex_hi := format('हर काटें: %s + %s।',x*y,3*w);
WHEN 'fraction_difference' THEN
x:=3+a%10; y:=2+b%9;
 q_en := format('Write %s/12 + %s/18 − 1/9 as n/36. Find n.',x,y); q_hi := format('%s/12 + %s/18 − 1/9 को 36 हर में लिखने पर अंश क्या है?',x,y); answer := (3*x+2*y-4); wrong := ARRAY[3*x+2*y+4,2*x+3*y-4,3*x+2*y-2]::numeric[]; ex_en := format('With denominator 36: %s + %s − 4.',3*x,2*y); ex_hi := format('36 हर पर: %s + %s − 4।',3*x,2*y);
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
x:=5*(6+a%7); y:=2+b%4; z:=2+c%4;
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
x:=2+a%5; y:=x+1+b%4; z:=3+c%6;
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
x:=(ARRAY[20,50,60,75])[1+a%4];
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
x:=5*(1+a%4); y:=(ARRAY[2,3])[1+b%2];
 q_en := format('Equal distances are covered at %s and %s km/h. Average speed (km/h)?',x*(y+1),x*(y+1)*y); q_hi := format('समान दूरियाँ %s और %s किमी/घंटा से तय की गईं। औसत गति (किमी/घंटा)?',x*(y+1),x*(y+1)*y); answer := (2*x*y); wrong := ARRAY[x*(y+1),x*(y+1)*(y+1)/2.0,x*y]::numeric[]; ex_en := format('For equal distances use 2ab/(a+b): a=%s, b=%s.',x*(y+1),x*(y+1)*y); ex_hi := format('समान दूरी के लिए 2ab/(a+b): a=%s, b=%s।',x*(y+1),x*(y+1)*y);
WHEN 'direction_triple' THEN
x:=2+a%12;
 q_en := format('Walk %s m north, then %s m east. Shortest distance from start (m)?',3*x,4*x); q_hi := format('%s मीटर उत्तर, फिर %s मीटर पूर्व चले। प्रारंभ से न्यूनतम दूरी (मीटर)?',3*x,4*x); answer := (5*x); wrong := ARRAY[7*x,4*x,6*x]::numeric[]; ex_en := format('Use the 3:4:5 right triangle, scaled by %s.',x); ex_hi := format('3:4:5 समकोण त्रिभुज, गुणक %s।',x);
WHEN 'ranking_total' THEN
x:=6+a%25; y:=7+b%25;
 q_en := format('A is at position %s from the left and %s from the right. Total people?',x,y); q_hi := format('A बाएँ से %sवें और दाएँ से %sवें स्थान पर है। कुल व्यक्ति?',x,y); answer := (x+y-1); wrong := ARRAY[x+y,x+y-2,x+y+1]::numeric[]; ex_en := format('Total = %s + %s − 1.',x,y); ex_hi := format('कुल = %s + %s − 1।',x,y);
WHEN 'calendar_offset' THEN
x:=1+a%7; y:=15+b%80;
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
 q_en := format('Smaller angle between clock hands at %s:%s (degrees)?',x,lpad(y::text,2,'0')); q_hi := format('%s:%s बजे घड़ी की सुइयों के बीच छोटा कोण (डिग्री)?',x,lpad(y::text,2,'0')); answer := (least(abs(30*x-5.5*y),360-abs(30*x-5.5*y))); wrong := ARRAY[least(abs(30*x-6*y),360-abs(30*x-6*y)),abs(least(abs(30*x-5.5*y),360-abs(30*x-5.5*y))-5),abs(least(abs(30*x-5.5*y),360-abs(30*x-5.5*y))-10)]::numeric[]; ex_en := format('Compute |30×%s − 5.5×%s|; take smaller arc.',x,y); ex_hi := format('|30×%s − 5.5×%s| निकालें; छोटा कोण लें।',x,y);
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
WHEN 'sm_fraction_percent' THEN
x:=(ARRAY[1,3,5,7])[1+a%4];
 q_en := format('Convert %s/8 to a percentage (%%).',x); q_hi := format('%s/8 को प्रतिशत (%%) में बदलें।',x); answer := (x*12.5); wrong := ARRAY[x*10,x*25,x*12.5+5]::numeric[]; ex_en := format('Multiply %s/8 by 100.',x); ex_hi := format('%s/8 को 100 से गुणा करें।',x);
WHEN 'sm_25_shortcut' THEN
x:=4*(5+a%19);
 q_en := format('%s × 25 = ?',x); q_hi := format('%s × 25 = ?',x); answer := (x*25); wrong := ARRAY[x*20,x*50,x*25+25]::numeric[]; ex_en := format('Multiply by 100 and divide by 4: %s ÷ 4 × 100.',x); ex_hi := format('100 से गुणा और 4 से भाग: %s ÷ 4 × 100।',x);
WHEN 'sm_square_ending5' THEN
x:=2+a%7;
 q_en := format('%s² = ?',10*x+5); q_hi := format('%s² = ?',10*x+5); answer := (100*x*(x+1)+25); wrong := ARRAY[100*x*x+25,100*x*(x+1)+5,100*x*(x+2)+25]::numeric[]; ex_en := format('Multiply %s by %s and append 25.',x,x+1); ex_hi := format('%s को %s से गुणा करें और अंत में 25 लगाएँ।',x,x+1);
WHEN 'sm_gp' THEN
x:=2+a%8;y:=2+b%2;
 q_en := format('%s, %s, %s, %s, ? (constant ratio)',x,x*y,x*y*y,x*y*y*y); q_hi := format('%s, %s, %s, %s, ? (समान अनुपात)',x,x*y,x*y*y,x*y*y*y); answer := (x*y*y*y*y); wrong := ARRAY[x*y*y*y+y,x*y*y*y*(y+1),x*y*y*y*y+x]::numeric[]; ex_en := format('Multiply each term by %s.',y); ex_hi := format('हर पद को %s से गुणा करें।',y);
WHEN 'sm_exact_exponent' THEN
x:=2+a%3; y:=2+b%3; z:=2+c%3;
 q_en := format('%s^%s × %s^%s ÷ %s^%s = ?',x,y+1,x,z,x,y); q_hi := format('%s^%s × %s^%s ÷ %s^%s = ?',x,y+1,x,z,x,y); answer := (x::numeric^(z+1)); wrong := ARRAY[x::numeric^z,x::numeric^(z+2),x::numeric^(y+z)]::numeric[]; ex_en := format('Add multiplication exponents and subtract division exponent; exponent = %s.',z+1); ex_hi := format('गुणा की घात जोड़ें, भाग की घटाएँ; घात = %s।',z+1);
WHEN 'sm_fraction_lcm' THEN
x:=4+a%3;y:=2+b%4;
 q_en := format('Write %s/6 − %s/9 as n/18. Find n.',x,y); q_hi := format('%s/6 − %s/9 को n/18 में लिखें। n ज्ञात करें।',x,y); answer := (3*x-2*y); wrong := ARRAY[3*x+2*y,2*x-3*y,3*x-y]::numeric[]; ex_en := format('Use common denominator 18: %s − %s.',3*x,2*y); ex_hi := format('समान हर 18: %s − %s।',3*x,2*y);
WHEN 'sm_approx_percent' THEN
x:=40+4*(a%20);y:=2+b%4;
 q_en := format('Round operands to nearest integers: 25.01%% of %s ÷ %s ≈ ?',trim_scale(x*y-0.02),trim_scale(y+0.01)); q_hi := format('संख्याओं को निकटतम पूर्णांक तक पूर्णांकित करें: 25.01%% × %s ÷ %s ≈ ?',trim_scale(x*y-0.02),trim_scale(y+0.01)); answer := (x/4); wrong := ARRAY[x/2,x/4+2,x/4-2]::numeric[]; ex_en := format('Round to 25%% of %s ÷ %s; 25%% = 1/4.',x*y,y); ex_hi := format('25%% × %s ÷ %s; 25%% = 1/4।',x*y,y);
WHEN 'sm_missing_divisor' THEN
x:=6+a%12;y:=3+b%9;z:=2+c%6;
 q_en := format('%s ÷ ? + %s = %s',x*y,z,x+z); q_hi := format('%s ÷ ? + %s = %s',x*y,z,x+z); answer := (y); wrong := ARRAY[x,y+z,y+1]::numeric[]; ex_en := format('Subtract %s from the right; then divide %s by %s.',z,x*y,x); ex_hi := format('दाईं ओर से %s घटाएँ; फिर %s को %s से भाग दें।',z,x*y,x);
WHEN 'sm_quad_sum' THEN
x:=2+a%7;y:=x+1+b%6;
 q_en := format('x² − %sx + %s = 0. Find the sum of its two roots.',x+y,x*y); q_hi := format('x² − %sx + %s = 0। दोनों मूलों का योग क्या है?',x+y,x*y); answer := (x+y); wrong := ARRAY[x*y,x+y+1,x+y-1]::numeric[]; ex_en := format('For a monic quadratic the sum is the negative of the x coefficient: %s.',x+y); ex_hi := format('द्विघात में मूलों का योग x के गुणांक का ऋणात्मक: %s।',x+y);
WHEN 'sm_alternating' THEN
x:=3+a%10;y:=2+b%5;z:=3+c%7;
 q_en := format('%s, %s, %s, %s, %s, ? (alternate × and +)',x,x*y,x*y+z,(x*y+z)*y,(x*y+z)*y+z); q_hi := format('%s, %s, %s, %s, %s, ? (बारी-बारी × और +)',x,x*y,x*y+z,(x*y+z)*y,(x*y+z)*y+z); answer := (((x*y+z)*y+z)*y); wrong := ARRAY[((x*y+z)*y+z)+z,((x*y+z)*y+z)*y+z,((x*y+z)*y+z)*(y+1)]::numeric[]; ex_en := format('Alternate ×%s and +%s; next operation is multiplication.',y,z); ex_hi := format('बारी-बारी ×%s और +%s; अगली क्रिया गुणा है।',y,z);
WHEN 'sm_root_ratio' THEN
x:=3+a%9;y:=3+b%7;z:=2+c%5;
 q_en := format('√(%s/%s) + ∛%s = ?',(x*z)*(x*z),z*z,y*y*y); q_hi := format('√(%s/%s) + ∛%s = ?',(x*z)*(x*z),z*z,y*y*y); answer := (x+y); wrong := ARRAY[x*z+y,x*y,x+y+z]::numeric[]; ex_en := format('The square-root quotient is %s; cube root is %s.',x,y); ex_hi := format('वर्गमूल का भागफल %s; घनमूल %s।',x,y);
WHEN 'sm_reverse_percent' THEN
x:=20+a%60; y:=(ARRAY[4,5,8,10])[1+b%4];
 q_en := format('%s%% of a number equals %s. Find the number.',trim_scale(100.0/y),x); q_hi := format('एक संख्या का %s%% = %s। संख्या ज्ञात करें।',trim_scale(100.0/y),x); answer := (x*y); wrong := ARRAY[x*(y-1),x*(y+1),x+y]::numeric[]; ex_en := format('The percentage equals 1/%s; multiply by %s.',y,y); ex_hi := format('प्रतिशत 1/%s है; %s से गुणा करें।',y,y);
WHEN 'qa_divisibility' THEN
x:=2+a%6;y:=1+b%7;z:=(9-(x+y)%9)%9;
 q_en := format('Find digit d so the 3-digit number %s d %s is divisible by 9 (d may be 0–8).',x,y); q_hi := format('तीन अंकों की संख्या %s d %s को 9 से विभाज्य बनाने वाला d (0–8) ज्ञात करें।',x,y); answer := (z); wrong := ARRAY[(z+1)%9,(z+2)%9,(z+4)%9]::numeric[]; ex_en := format('Digit sum %s + d must be a multiple of 9.',x+y); ex_hi := format('अंकों का योग %s + d, 9 का गुणज होना चाहिए।',x+y);
WHEN 'qa_unit_digit' THEN
x:=(ARRAY[2,3,7,8])[1+a%4];y:=12+b%60;
 q_en := format('Find the unit digit of %s^%s.',x,y); q_hi := format('%s^%s का इकाई अंक क्या है?',x,y); answer := ((x::numeric^((y-1)%4+1))%10); wrong := ARRAY[((x::numeric^((y-1)%4+1))%10+1)%10,((x::numeric^((y-1)%4+1))%10+3)%10,((x::numeric^((y-1)%4+1))%10+5)%10]::numeric[]; ex_en := format('Unit digits repeat every four powers; reduce %s modulo 4.',y); ex_hi := format('इकाई अंक चार घातों में दोहरते हैं; %s को 4 से भाग का शेष लें।',y);
WHEN 'qa_remainder' THEN
x:=6+a%8;y:=2+b%10;z:=1+c%(x-1);
 q_en := format('What is the remainder when %s is divided by %s?',x*y+z,x); q_hi := format('%s को %s से भाग देने पर शेषफल क्या है?',x*y+z,x); answer := (z); wrong := ARRAY[(z+1)%x,(z+2)%x,(z+3)%x]::numeric[]; ex_en := format('%s = %s × %s + %s.',x*y+z,x,y,z); ex_hi := format('%s = %s × %s + %s।',x*y+z,x,y,z);
WHEN 'qa_simple_interest' THEN
x:=1000*(2+a%8);y:=(ARRAY[5,10,12,15])[1+b%4];z:=2+c%4;
 q_en := format('Simple interest on ₹%s at %s%% p.a. for %s years (₹)?',x,y,z); q_hi := format('₹%s पर %s%% वार्षिक दर से %s वर्षों का साधारण ब्याज (₹)?',x,y,z); answer := (x*y*z/100); wrong := ARRAY[x*y/100,x*y*z/100+x/10,x*y*z/100-x/10]::numeric[]; ex_en := format('SI = %s × %s × %s / 100.',x,y,z); ex_hi := format('साधारण ब्याज = %s × %s × %s / 100।',x,y,z);
WHEN 'qa_partnership' THEN
x:=2+a%5;y:=3+b%6;z:=100*(3+c%9);
 q_en := format('A invests ₹%s and B ₹%s for equal time. Total profit ₹%s. A’s share (₹)?',1000*x,1000*y,(x+y)*z); q_hi := format('A ₹%s और B ₹%s समान समय के लिए लगाते हैं। कुल लाभ ₹%s। A का भाग (₹)?',1000*x,1000*y,(x+y)*z); answer := (x*z); wrong := ARRAY[y*z,(x+y)*z,(x+1)*z]::numeric[]; ex_en := format('Profit ratio = %s:%s; one part = ₹%s.',x,y,z); ex_hi := format('लाभ अनुपात = %s:%s; एक भाग = ₹%s।',x,y,z);
WHEN 'qa_linear' THEN
x:=3+a%12;y:=2+b%6;z:=4+c%13;
 q_en := format('Solve %sx + %s = %s.',y,z,y*x+z); q_hi := format('%sx + %s = %s हल करें।',y,z,y*x+z); answer := (x); wrong := ARRAY[x+1,x-1,x+z]::numeric[]; ex_en := format('Subtract %s then divide by %s.',z,y); ex_hi := format('%s घटाकर %s से भाग दें।',z,y);
WHEN 'qa_quadratic_root' THEN
x:=2+a%8;y:=x+1+b%5;
 q_en := format('Find the larger root of x² − %sx + %s = 0.',x+y,x*y); q_hi := format('x² − %sx + %s = 0 का बड़ा मूल ज्ञात करें।',x+y,x*y); answer := (y); wrong := ARRAY[x,x+y,y+1]::numeric[]; ex_en := format('Factor as (x−%s)(x−%s).',x,y); ex_hi := format('गुणनखंड (x−%s)(x−%s)।',x,y);
WHEN 'qa_ratio_chain' THEN
x:=2+a%5;y:=3+b%5;z:=2+c%5;w:=2+d%4;
 q_en := format('A:B = %s:%s and B:C = %s:%s. If C = %s, find A.',x,y,y*z,w,w*5); q_hi := format('A:B = %s:%s और B:C = %s:%s। यदि C = %s, तो A ज्ञात करें।',x,y,y*z,w,w*5); answer := (x*z*5); wrong := ARRAY[x*5,y*z*5,(x*z+1)*5]::numeric[]; ex_en := format('A:B:C = %s:%s:%s; multiply first part by 5.',x*z,y*z,w); ex_hi := format('A:B:C = %s:%s:%s; पहले भाग को 5 से गुणा करें।',x*z,y*z,w);
WHEN 'qa_average_replace' THEN
x:=4+a%8;y:=12+b%30;z:=2+c%4;w:=10+d%18;
 q_en := format('Mean of %s numbers is %s. Replace %s with %s. New mean?',x,y,w,w+x*z); q_hi := format('%s संख्याओं का औसत %s है। %s को %s से बदलें। नया औसत?',x,y,w,w+x*z); answer := (y+z); wrong := ARRAY[y-z,y+x*z,y+z+1]::numeric[]; ex_en := format('Total increases by %s; mean rises by %s.',x*z,z); ex_hi := format('योग %s बढ़ता है; औसत %s बढ़ता है।',x*z,z);
WHEN 'qa_angle_ratio' THEN
x:=(ARRAY[2,3,6])[1+a%3];
 q_en := format('Triangle angles are in ratio 1:2:%s. Largest angle (degrees)?',x); q_hi := format('त्रिभुज के कोण 1:2:%s अनुपात में हैं। सबसे बड़ा कोण (डिग्री)?',x); answer := (round(180.0*x/(3+x),2)); wrong := ARRAY[round(180.0/(3+x),2),round(360.0/(3+x),2),round(180.0*x/(3+x),2)+5]::numeric[]; ex_en := format('Divide 180 by %s, multiply by %s; round to 2 decimals.',3+x,x); ex_hi := format('180 को %s से भाग, %s से गुणा; दो दशमलव तक।',3+x,x);
WHEN 'qa_rectangle' THEN
x:=5+a%20;y:=x+2+b%10;
 q_en := format('Rectangle length %s cm, perimeter %s cm. Find width (cm).',y,2*(x+y)); q_hi := format('आयत की लंबाई %s सेमी, परिमाप %s सेमी। चौड़ाई (सेमी)?',y,2*(x+y)); answer := (x); wrong := ARRAY[y,x+y,x+1]::numeric[]; ex_en := format('Half perimeter = %s; subtract length.',x+y); ex_hi := format('अर्धपरिमाप = %s; लंबाई घटाएँ।',x+y);
WHEN 'qa_area_scale' THEN
x:=(ARRAY[10,20,25,30,50])[1+a%5];
 q_en := format('Square side increases by %s%%. Area increases by what percentage?',x); q_hi := format('वर्ग की भुजा %s%% बढ़ती है। क्षेत्रफल कितने प्रतिशत बढ़ेगा?',x); answer := (2*x+x*x/100.0); wrong := ARRAY[x,2*x,3*x]::numeric[]; ex_en := format('Area scales as (1+%s/100)².',x); ex_hi := format('क्षेत्रफल (1+%s/100)² से बदलता है।',x);
WHEN 'qa_circle_area' THEN
x:=7*(1+a%4);
 q_en := format('Circle radius %s cm. Area (cm²), using π=22/7?',x); q_hi := format('वृत्त की त्रिज्या %s सेमी। π=22/7 लेकर क्षेत्रफल (सेमी²)?',x); answer := (22*x*x/7); wrong := ARRAY[44*x/7,22*x/7,22*x*x/7+22]::numeric[]; ex_en := format('Area = 22/7 × %s².',x); ex_hi := format('क्षेत्रफल = 22/7 × %s²।',x);
WHEN 'qa_trig_ratio' THEN
x:=1+a%6;
 q_en := format('An acute angle has opposite side %s and hypotenuse %s in a right triangle. Find adjacent side.',3*x,5*x); q_hi := format('समकोण त्रिभुज में न्यून कोण की सम्मुख भुजा %s, कर्ण %s है। आसन्न भुजा ज्ञात करें।',3*x,5*x); answer := (4*x); wrong := ARRAY[3*x,5*x,2*x]::numeric[]; ex_en := format('Use 3:4:5 triangle, scale %s.',x); ex_hi := format('3:4:5 त्रिभुज का गुणक %s।',x);
WHEN 'qa_trig_identity' THEN
x:=2+a%5;y:=1+b%4;
 q_en := format('If tan²θ = %s/%s, express sec²θ as n/%s. Find n.',x,y,y); q_hi := format('यदि tan²θ = %s/%s है, तो sec²θ = n/%s में n ज्ञात करें।',x,y,y); answer := (x+y); wrong := ARRAY[x,y,x+y+1]::numeric[]; ex_en := format('sec²θ = 1 + tan²θ = (%s+%s)/%s.',x,y,y); ex_hi := format('sec²θ = 1 + tan²θ = (%s+%s)/%s।',x,y,y);
WHEN 'qa_height_shadow' THEN
x:=5+a%24;
 q_en := format('A pole casts a shadow of %s m when the sun elevation is 45°. Height (m)?',x); q_hi := format('सूर्य का उन्नयन कोण 45° है, खंभे की छाया %s मीटर। ऊँचाई (मीटर)?',x); answer := (x); wrong := ARRAY[2*x,x+2,x-2]::numeric[]; ex_en := format('tan 45° = 1; height equals %s m.',x); ex_hi := format('tan 45° = 1; ऊँचाई %s मीटर।',x);
WHEN 'qa_di_growth' THEN
x:=20*(5+a%12);y:=(ARRAY[10,20,25,50])[1+b%4];
 q_en := format('Sales: January %s units; February %s units. Percentage growth (%%)?',x,x*(100+y)/100); q_hi := format('बिक्री: जनवरी %s इकाई; फरवरी %s इकाई। प्रतिशत वृद्धि (%%)?',x,x*(100+y)/100); answer := (y); wrong := ARRAY[100-y,y+5,y/2.0]::numeric[]; ex_en := format('Growth = (new − old)/old × 100; difference %s.',x*y/100); ex_hi := format('वृद्धि = (नया − पुराना)/पुराना × 100; अंतर %s।',x*y/100);
WHEN 'qa_work_remaining' THEN
x:=2+a%6;y:=2+b%4;z:=1+c%3;
 q_en := format('A can finish in %s days; after working alone %s days, find n if remaining fraction is n/%s.',x*y,x,y); q_hi := format('A %s दिनों में काम कर सकता है; %s दिन काम करने के बाद शेष अंश n/%s में n ज्ञात करें।',x*y,x,y); answer := (y-1); wrong := ARRAY[1,y,y+1]::numeric[]; ex_en := format('A completed 1/%s, so %s/%s remains.',y,y-1,y); ex_hi := format('A ने 1/%s किया, शेष %s/%s।',y,y-1,y);
WHEN 'qa_mixture_dilute' THEN
x:=4+a%8;y:=2+b%4;z:=2+c%5;
 q_en := format('Milk:water = %s:%s in %s L. How much water (L) must be added to make the ratio 1:1?',y+x,y,(x+2*y)*z); q_hi := format('%s:%s अनुपात में दूध:पानी, कुल %s लीटर। अनुपात 1:1 के लिए कितना पानी (लीटर) मिलाएँ?',y+x,y,(x+2*y)*z); answer := (x*z); wrong := ARRAY[y*z,(x+y)*z,(x+1)*z]::numeric[]; ex_en := format('Milk exceeds water by %s parts, each %s L.',x,z); ex_hi := format('दूध पानी से %s भाग अधिक है; एक भाग %s लीटर।',x,z);
WHEN 'qa_ci_amount' THEN
x:=1000*(2+a%7);y:=(ARRAY[10,20,30])[1+b%3];
 q_en := format('Amount on ₹%s at %s%% compound interest annually for 2 years (₹)?',x,y); q_hi := format('₹%s पर %s%% वार्षिक चक्रवृद्धि ब्याज से 2 वर्ष बाद राशि (₹)?',x,y); answer := (x*(100+y)*(100+y)/10000); wrong := ARRAY[x*(100+2*y)/100,x*y*y/10000,x*(100+y)/100]::numeric[]; ex_en := format('Amount = %s × (%s/100)².',x,100+y); ex_hi := format('राशि = %s × (%s/100)²।',x,100+y);
WHEN 'qa_modular' THEN
x:=4+a%7;y:=3+b%6;z:=1+c%(x-1);
 q_en := format('If N leaves remainder %s when divided by %s, what remainder does %sN leave?',z,x,y); q_hi := format('N का शेष %s है, भाजक %s। %sN का शेष क्या होगा?',z,x,y); answer := ((z*y)%x); wrong := ARRAY[((z*y)%x+1)%x,((z*y)%x+2)%x,((z*y)%x+3)%x]::numeric[]; ex_en := format('Reduce %s × %s modulo %s.',z,y,x); ex_hi := format('%s × %s को %s से भाग का शेष।',z,y,x);
WHEN 'vr_alphabet_positions' THEN
x:=2+a%20;y:=1+b%5;
 q_en := format('How many letters are strictly between alphabet positions %s and %s?',x,x+y); q_hi := format('वर्णमाला के स्थान %s और %s के बीच कितने अक्षर हैं?',x,x+y); answer := (y-1); wrong := ARRAY[y,y+1,y+2]::numeric[]; ex_en := format('Subtract positions and then subtract 1: %s−%s−1.',x+y,x); ex_hi := format('स्थानों का अंतर लेकर 1 घटाएँ: %s−%s−1।',x+y,x);
WHEN 'vr_letter_series' THEN
x:=1+a%5;y:=2+b%3;
 q_en := format('Find alphabet position of next letter: %s, %s, %s, %s, ? (constant forward gap).',substr(alphabet,x,1),substr(alphabet,x+y,1),substr(alphabet,x+2*y,1),substr(alphabet,x+3*y,1)); q_hi := format('अगले अक्षर का स्थान क्रमांक: %s, %s, %s, %s, ? (समान आगे का अंतर)।',substr(alphabet,x,1),substr(alphabet,x+y,1),substr(alphabet,x+2*y,1),substr(alphabet,x+3*y,1)); answer := (x+4*y); wrong := ARRAY[x+4*y+1,x+4*y-1,x+4*y+2]::numeric[]; ex_en := format('Add %s to each alphabet position. Answer is the position number.',y); ex_hi := format('हर वर्णमाला स्थान में %s जोड़ें। उत्तर स्थान क्रमांक है।',y);
WHEN 'vr_relation_chain' THEN
x:=1+a%6; word:=substr(alphabet,x,4);
 q_en := format('%s > %s ≥ %s = %s. Relation between first and last letter?',substr(word,1,1),substr(word,2,1),substr(word,3,1),substr(word,4,1)); q_hi := format('%s > %s ≥ %s = %s। पहले और अंतिम अक्षर का संबंध?',substr(word,1,1),substr(word,2,1),substr(word,3,1),substr(word,4,1)); correct_text := '>'; raw_options := ARRAY['<','=','Cannot determine / निर्धारित नहीं']::text[]; ex_en := format('Strict > followed by ≥ and = implies >.'); ex_hi := format('कठोर > के बाद ≥ और = से > निष्कर्ष।');
WHEN 'vr_syllogism' THEN
x:=1+a%15; word:=substr(alphabet,x,3);
 q_en := format('All %s are %s. No %s is %s. Which conclusion about first and last groups follows?',substr(word,1,1),substr(word,2,1),substr(word,2,1),substr(word,3,1)); q_hi := format('सभी %s, %s हैं। कोई %s, %s नहीं है। पहले और अंतिम समूह पर कौन-सा निष्कर्ष सही है?',substr(word,1,1),substr(word,2,1),substr(word,2,1),substr(word,3,1)); correct_text := 'Disjoint / असंबद्ध'; raw_options := ARRAY['All overlap / सभी समान','Some overlap / कुछ समान','Undetermined / अनिश्चित']::text[]; ex_en := format('First group is inside the middle group, which is disjoint from the last.'); ex_hi := format('पहला समूह मध्य समूह के भीतर है, जो अंतिम से असंबद्ध है।');
WHEN 'vr_seat_linear' THEN
x:=1+a%20; word:=substr(alphabet,x,5);
 q_en := format('Five people %s sit facing north. %s is leftmost; %s is rightmost; %s is central; %s is immediately left of centre. Who is fourth from left?',concat_ws(',',substr(word,3,1),substr(word,1,1),substr(word,5,1),substr(word,4,1),substr(word,2,1)),substr(word,1,1),substr(word,5,1),substr(word,3,1),substr(word,2,1));
 q_hi := format('पाँच व्यक्ति %s उत्तर की ओर बैठे हैं। %s सबसे बाएँ; %s सबसे दाएँ; %s मध्य में; %s मध्य के ठीक बाएँ। बाएँ से चौथा कौन?',concat_ws(',',substr(word,3,1),substr(word,1,1),substr(word,5,1),substr(word,4,1),substr(word,2,1)),substr(word,1,1),substr(word,5,1),substr(word,3,1),substr(word,2,1));
 correct_text := substr(word,4,1); raw_options := ARRAY[substr(word,2,1),substr(word,3,1),substr(word,5,1)]; ex_en := format('The known seats fix the remaining fourth seat: %s.',substr(word,4,1)); ex_hi := format('ज्ञात स्थानों से शेष चौथा स्थान %s है।',substr(word,4,1));
WHEN 'vr_blood_relation' THEN
x:=1+a%21;word:=substr(alphabet,x,3);
 q_en := format('%s is the mother of %s. %s is the father of %s. How is the first person related to the last?',substr(word,1,1),substr(word,2,1),substr(word,2,1),substr(word,3,1)); q_hi := format('%s, %s की माता है। %s, %s का पिता है। पहली व्यक्ति का अंतिम से संबंध?',substr(word,1,1),substr(word,2,1),substr(word,2,1),substr(word,3,1)); correct_text := 'Grandmother / दादी'; raw_options := ARRAY['Mother / माता','Sister / बहन','Aunt / चाची']::text[]; ex_en := format('Mother of the father is paternal grandmother.'); ex_hi := format('पिता की माता दादी है।');
WHEN 'vr_set_only' THEN
x:=8+a%25;y:=7+b%20;z:=3+c%8;
 q_en := format('%s study A, %s study B, %s both. How many study exactly one?',x+z,y+z,z); q_hi := format('%s A पढ़ते हैं, %s B, %s दोनों। ठीक एक पढ़ने वाले कितने?',x+z,y+z,z); answer := (x+y); wrong := ARRAY[x+y+z,x+y+2*z,x+y-z]::numeric[]; ex_en := format('Add both totals and subtract twice the intersection: %s × 2.',z); ex_hi := format('दोनों योग में से प्रतिच्छेद का दुगुना घटाएँ: %s × 2।',z);
WHEN 'vr_order_gap' THEN
x:=5+a%18;y:=3+b%9;z:=4+c%10;
 q_en := format('A is %s from left. B is %s places to A’s right (position difference). There are %s people to B’s right. Total row size?',x,y,z); q_hi := format('A बाएँ से %s है। B, A से %s स्थान दाएँ है। B के दाएँ %s व्यक्ति हैं। कुल कितने?',x,y,z); answer := (x+y+z); wrong := ARRAY[x+y+z+1,x+y+z-1,x+z]::numeric[]; ex_en := format('B’s left rank is %s; add %s.',x+y,z); ex_hi := format('B का बायाँ क्रम %s; %s जोड़ें।',x+y,z);
WHEN 'vr_matrix' THEN
x:=2+a%6;y:=3+b%6;z:=2+c%5;
 q_en := format('Rows follow (first × second) + 1. (%s,%s,%s), (%s,%s,?)',x,y,x*y+1,y,z); q_hi := format('पंक्ति नियम (पहला × दूसरा) + 1। (%s,%s,%s), (%s,%s,?)',x,y,x*y+1,y,z); answer := (y*z+1); wrong := ARRAY[y*z,y+z+1,y*z-1]::numeric[]; ex_en := format('%s × %s + 1.',y,z); ex_hi := format('%s × %s + 1।',y,z);
WHEN 'vr_clock_elapsed' THEN
x:=1+a%11;y:=(ARRAY[5,10,15,20,25])[1+b%5];
 q_en := format('At %s:%s, how many minutes until the next full hour?',x,lpad(y::text,2,'0')); q_hi := format('%s:%s बजे अगले पूरे घंटे तक कितने मिनट हैं?',x,lpad(y::text,2,'0')); answer := (60-y); wrong := ARRAY[y,60-y+5,60-y-5]::numeric[]; ex_en := format('60 − %s minutes.',y); ex_hi := format('60 − %s मिनट।',y);
WHEN 'sm_half_double' THEN
x:=2*(8+a%20); y:=5*(3+b%6);
 q_en := format('%s × %s ÷ 10 = ?',x,y); q_hi := format('%s × %s ÷ 10 = ?',x,y); answer := (x*y/10); wrong := ARRAY[x*y/5,x*y/20.0,x*y/10+5]::numeric[]; ex_en := format('Divide the second factor by 5 and halve %s first.',x); ex_hi := format('पहले %s का आधा लें और दूसरे गुणक को 5 से भाग दें।',x);
WHEN 'sm_multiply_125' THEN
x:=8*(2+a%18);
 q_en := format('%s × 125 = ?',x); q_hi := format('%s × 125 = ?',x); answer := (x/8*1000); wrong := ARRAY[x*100,x/4*1000,x*125+100]::numeric[]; ex_en := format('125 = 1000/8. Divide %s by 8 first.',x); ex_hi := format('125 = 1000/8। पहले %s को 8 से भाग दें।',x);
WHEN 'sm_decimal_scale' THEN
x:=2+a%18;y:=4*(2+b%18);
 q_en := format('%s × %s = ?',trim_scale(x/4.0),y); q_hi := format('%s × %s = ?',trim_scale(x/4.0),y); answer := (x*y/4); wrong := ARRAY[x*y,x*y/2,x*y/4+2]::numeric[]; ex_en := format('Multiply %s by %s after cancelling the factor 4.',x,y/4); ex_hi := format('4 काटकर %s और %s का गुणा करें।',x,y/4);
WHEN 'sm_fraction_of_difference' THEN
x:=5+a%18;y:=3+b%10;z:=2+c%5;
 q_en := format('3/4 of (%s − %s) + %s = ?',4*(x+y),4*y,z); q_hi := format('3/4 × (%s − %s) + %s = ?',4*(x+y),4*y,z); answer := (3*x+z); wrong := ARRAY[4*x+z,3*x-z,x+z]::numeric[]; ex_en := format('Difference is %s; multiply by 3/4, add %s.',4*x,z); ex_hi := format('अंतर %s है; 3/4 से गुणा और %s जोड़ें।',4*x,z);
WHEN 'sm_fraction_of_fraction' THEN
x:=3+a%15;y:=2+b%5;
 q_en := format('2/3 of 3/5 of %s = ?',5*x*y); q_hi := format('2/3 × 3/5 × %s = ?',5*x*y); answer := (2*x*y); wrong := ARRAY[3*x*y,x*y,5*x*y]::numeric[]; ex_en := format('Cancel 3; take 2/5 of %s.',5*x*y); ex_hi := format('3 काटें; %s का 2/5 लें।',5*x*y);
WHEN 'sm_decimal_divide' THEN
x:=4+a%20;y:=2+b%7;
 q_en := format('%s ÷ %s = ?',trim_scale(x*y/10.0),trim_scale(y/10.0)); q_hi := format('%s ÷ %s = ?',trim_scale(x*y/10.0),trim_scale(y/10.0)); answer := (x); wrong := ARRAY[x*10,x/10.0,x+2]::numeric[]; ex_en := format('Multiply both operands by 10; divide %s by %s.',x*y,y); ex_hi := format('दोनों संख्याओं को 10 से गुणा; %s को %s से भाग दें।',x*y,y);
WHEN 'sm_percent_thirds' THEN
x:=8+a%30;y:=3+b%7;
 q_en := format('33⅓%% of %s = ?',3*x*y); q_hi := format('33⅓%% × %s = ?',3*x*y); answer := (x*y); wrong := ARRAY[2*x*y,3*x*y,x*y+3]::numeric[]; ex_en := format('33⅓%% = 1/3; divide %s by 3.',3*x*y); ex_hi := format('33⅓%% = 1/3; %s को 3 से भाग दें।',3*x*y);
WHEN 'sm_percent_difference' THEN
x:=5+a%25;y:=2+b%12;
 q_en := format('75%% of %s − 12.5%% of %s = ?',4*x,8*y); q_hi := format('75%% × %s − 12.5%% × %s = ?',4*x,8*y); answer := (3*x-y); wrong := ARRAY[3*x+y,2*x-y,3*x-2*y]::numeric[]; ex_en := format('Use 3/4 and 1/8; subtract %s from %s.',y,3*x); ex_hi := format('3/4 और 1/8 लें; %s को %s से घटाएँ।',y,3*x);
WHEN 'sm_approx_sum' THEN
x:=10*(2+a%9);y:=5*(2+b%7);z:=10*(2+c%8);
 q_en := format('Round each number to nearest integer: %s + %s × 2 − %s ≈ ?',trim_scale(x+0.03),trim_scale(y-0.02),trim_scale(z+0.01)); q_hi := format('हर संख्या को निकटतम पूर्णांक लें: %s + %s × 2 − %s ≈ ?',trim_scale(x+0.03),trim_scale(y-0.02),trim_scale(z+0.01)); answer := (x+2*y-z); wrong := ARRAY[(x+y)*2-z,x+y-z,x+2*y+z]::numeric[]; ex_en := format('Rounded expression is %s + %s × 2 − %s.',x,y,z); ex_hi := format('पूर्णांकित व्यंजक %s + %s × 2 − %s।',x,y,z);
WHEN 'sm_series_squares' THEN
x:=2+a%8;y:=2+b%8;
 q_en := format('%s, %s, %s, %s, ? (consecutive squares plus a constant)',x*x+y,(x+1)^2+y,(x+2)^2+y,(x+3)^2+y); q_hi := format('%s, %s, %s, %s, ? (क्रमागत वर्गों में एक समान संख्या जोड़ें)',x*x+y,(x+1)^2+y,(x+2)^2+y,(x+3)^2+y); answer := ((x+4)^2+y); wrong := ARRAY[(x+4)^2+y+1,(x+3)^2+y+4,(x+5)^2+y]::numeric[]; ex_en := format('Next term = %s² + %s.',x+4,y); ex_hi := format('अगला पद = %s² + %s।',x+4,y);
WHEN 'sm_series_halving' THEN
x:=3+a%15;y:=2+b%5;
 q_en := format('%s, %s, %s, %s, ? (halve then add a constant)',16*x+2*y,8*x+2*y,4*x+2*y,2*x+2*y); q_hi := format('%s, %s, %s, %s, ? (आधा कर समान संख्या जोड़ें)',16*x+2*y,8*x+2*y,4*x+2*y,2*x+2*y); answer := (x+2*y); wrong := ARRAY[x+y,2*x+y,x+3*y]::numeric[]; ex_en := format('Halve each term then add %s.',y); ex_hi := format('हर पद का आधा कर %s जोड़ें।',y);
WHEN 'sm_power_quotient' THEN
x:=2+a%3;y:=3+b%3;
 q_en := format('(%s^%s)² ÷ %s^%s = ?',x,y,x,2*y-2); q_hi := format('(%s^%s)² ÷ %s^%s = ?',x,y,x,2*y-2); answer := (x*x); wrong := ARRAY[x,x*x*x,x*x+1]::numeric[]; ex_en := format('Double exponent %s and subtract %s; exponent = 2.',y,2*y-2); ex_hi := format('घात %s का दुगुना कर %s घटाएँ; घात = 2।',y,2*y-2);
WHEN 'sm_root_product' THEN
x:=6+a%12;y:=3+b%8;
 q_en := format('√(%s × %s) = ?',x*x,y*y); q_hi := format('√(%s × %s) = ?',x*x,y*y); answer := (x*y); wrong := ARRAY[x+y,x*y*2,x*y+5]::numeric[]; ex_en := format('Take roots separately: %s × %s.',x,y); ex_hi := format('अलग मूल लें: %s × %s।',x,y);
WHEN 'sm_square_sum_identity' THEN
x:=5+a%11;y:=2+b%5;
 q_en := format('%s² + %s² − 2 × %s × %s = ?',x+y,y,x+y,y); q_hi := format('%s² + %s² − 2 × %s × %s = ?',x+y,y,x+y,y); answer := (x*x); wrong := ARRAY[(x+2*y)^2,(x+y)^2,x*x+2*y]::numeric[]; ex_en := format('Use (a−b)²; difference = %s.',x); ex_hi := format('(a−b)² लें; अंतर = %s।',x);
WHEN 'sm_quad_product' THEN
x:=2+a%8;y:=x+1+b%7;
 q_en := format('x² − %sx + %s = 0. Product of roots?',x+y,x*y); q_hi := format('x² − %sx + %s = 0। मूलों का गुणनफल?',x+y,x*y); answer := (x*y); wrong := ARRAY[x+y,x*y+1,x*y-1]::numeric[]; ex_en := format('For monic quadratics the product equals the constant term %s.',x*y); ex_hi := format('एकक द्विघात में मूलों का गुणनफल अचर पद %s है।',x*y);
WHEN 'sm_nested_fraction' THEN
x:=3+a%14;y:=2+b%7;
 q_en := format('(5/6 of %s) ÷ (2/3 of %s) = ?',6*x*y,3*y); q_hi := format('(5/6 × %s) ÷ (2/3 × %s) = ?',6*x*y,3*y); answer := (2.5*x); wrong := ARRAY[5*x,x*2,x*2.5+1]::numeric[]; ex_en := format('Numerator = %s, denominator = %s; cancel.',5*x*y,2*y); ex_hi := format('अंश = %s, हर = %s; काटें।',5*x*y,2*y);
WHEN 'sm_percent_equation' THEN
x:=8+a%18;y:=2+b%8;
 q_en := format('25%% of ? + 50%% of %s = %s',2*y,x+y); q_hi := format('25%% × ? + 50%% × %s = %s',2*y,x+y); answer := (4*x); wrong := ARRAY[x,2*x,4*x+4*y]::numeric[]; ex_en := format('Subtract %s; multiply the remainder by 4.',y); ex_hi := format('%s घटाएँ; शेष को 4 से गुणा करें।',y);
WHEN 'qa_prime_factor_count' THEN
x:=2+a%3;y:=1+b%3;
 q_en := format('How many positive factors does 2^%s × 3^%s have?',x,y); q_hi := format('2^%s × 3^%s के कितने धनात्मक गुणनखंड हैं?',x,y); answer := ((x+1)*(y+1)); wrong := ARRAY[x*y,x+y+1,(x+1)*y]::numeric[]; ex_en := format('Add 1 to each exponent and multiply: %s × %s.',x+1,y+1); ex_hi := format('हर घात में 1 जोड़कर गुणा: %s × %s।',x+1,y+1);
WHEN 'qa_lcm_pair' THEN
x:=2+a%10;y:=2+b%6;
 q_en := format('LCM of %s and %s?',x*y,x*(y+1)); q_hi := format('%s और %s का ल.स.?',x*y,x*(y+1)); answer := (x*y*(y+1)); wrong := ARRAY[x*y,x*(y+1),x*y*(y+1)*2]::numeric[]; ex_en := format('Consecutive factors %s and %s are coprime; multiply by common factor.',y,y+1); ex_hi := format('क्रमागत गुणक %s और %s सह-अभाज्य हैं; उभयनिष्ठ गुणक से गुणा करें।',y,y+1);
WHEN 'qa_hcf_pair' THEN
x:=3+a%12;y:=2+b%7;
 q_en := format('HCF of %s and %s?',x*y,x*(y+1)); q_hi := format('%s और %s का म.स.?',x*y,x*(y+1)); answer := (x); wrong := ARRAY[x*y,x+1,x-1]::numeric[]; ex_en := format('Their difference is %s and divides both.',x); ex_hi := format('अंतर %s है और दोनों को विभाजित करता है।',x);
WHEN 'qa_decimal_fraction' THEN
x:=(ARRAY[1,3,5,7])[1+a%4];
 q_en := format('Write %s as n/8. Find n.',trim_scale(x/8.0)); q_hi := format('%s को n/8 में लिखें। n ज्ञात करें।',trim_scale(x/8.0)); answer := (x); wrong := ARRAY[x+1,x+2,x-1]::numeric[]; ex_en := format('Multiply the decimal by 8.'); ex_hi := format('दशमलव को 8 से गुणा करें।');
WHEN 'qa_fraction_comparison' THEN
x:=3+a%7;y:=x+2+b%5;
 q_en := format('Which is larger: %s/%s or %s/%s? Give the numerator of the larger fraction.',x,y,x+1,y+1); q_hi := format('कौन बड़ा: %s/%s या %s/%s? बड़ी भिन्न का अंश दें।',x,y,x+1,y+1); answer := (x+1); wrong := ARRAY[x,y,y+1]::numeric[]; ex_en := format('Adding 1 to numerator and denominator of a proper fraction increases it.'); ex_hi := format('उचित भिन्न के अंश और हर में 1 जोड़ने से मान बढ़ता है।');
WHEN 'qa_population_growth' THEN
x:=100*(8+a%25);y:=(ARRAY[10,20,25,50])[1+b%4];
 q_en := format('Population %s rises by %s%%. New population?',x,y); q_hi := format('जनसंख्या %s में %s%% वृद्धि। नई जनसंख्या?',x,y); answer := (x*(100+y)/100); wrong := ARRAY[x*y/100,x*(100-y)/100,x*(100+y)/100+50]::numeric[]; ex_en := format('Multiply by %s/100.',100+y); ex_hi := format('%s/100 से गुणा करें।',100+y);
WHEN 'qa_expenditure_constant' THEN
x:=(ARRAY[25,50,60,100])[1+a%4];
 q_en := format('Price rises %s%%. By what percentage must consumption fall to keep spending unchanged? (Round to 2 decimals.)',x); q_hi := format('मूल्य %s%% बढ़ा। व्यय समान रखने के लिए खपत कितने प्रतिशत घटे? (दो दशमलव तक।)',x); answer := (round(100*x::numeric/(100+x),2)); wrong := ARRAY[x,100-x,round(100*x::numeric/(100+x),2)+5]::numeric[]; ex_en := format('Required decrease = %s/(100+%s) × 100.',x,x); ex_hi := format('आवश्यक कमी = %s/(100+%s) × 100।',x,x);
WHEN 'qa_inverse_workers' THEN
x:=3+a%10;y:=4+b%9;z:=2+c%3;
 q_en := format('%s workers finish in %s days. How many days for %s equally efficient workers?',x,y*z,x*z); q_hi := format('%s श्रमिक %s दिनों में काम करते हैं। %s समान दक्ष श्रमिक कितने दिन लेंगे?',x,y*z,x*z); answer := (y); wrong := ARRAY[y*z,y+z,y*z*z]::numeric[]; ex_en := format('Workers × days stays fixed; workforce is multiplied by %s.',z); ex_hi := format('श्रमिक × दिन स्थिर; श्रमिकों की संख्या %s गुनी है।',z);
WHEN 'qa_direct_ratio' THEN
x:=3+a%8;y:=2+b%7;z:=5*(2+c%12);
 q_en := format('%s identical items cost ₹%s. Cost of %s items (₹)?',x,x*z,x+y); q_hi := format('%s समान वस्तुओं का मूल्य ₹%s। %s वस्तुओं का मूल्य (₹)?',x,x*z,x+y); answer := ((x+y)*z); wrong := ARRAY[y*z,x*z,(x+y+1)*z]::numeric[]; ex_en := format('Unit price is ₹%s; multiply by %s.',z,x+y); ex_hi := format('प्रति वस्तु ₹%s; %s से गुणा करें।',z,x+y);
WHEN 'qa_weighted_average' THEN
x:=10+a%20;y:=2+b%5;z:=3+c%8;
 q_en := format('%s students average %s marks; %s students average %s. Combined mean?',y,x,2*y,x+3*z); q_hi := format('%s छात्रों के औसत अंक %s; %s छात्रों के औसत %s। संयुक्त औसत?',y,x,2*y,x+3*z); answer := (x+2*z); wrong := ARRAY[x+z,x+3*z,x+z*1.5]::numeric[]; ex_en := format('Second group is twice as large: first mean + %s.',2*z); ex_hi := format('दूसरा समूह दुगुना है: पहले औसत में %s जोड़ें।',2*z);
WHEN 'qa_average_removed' THEN
x:=4+a%8;y:=15+b%20;z:=1+c%4;
 q_en := format('Mean of %s numbers is %s. Remove %s. New mean?',x,y,y+(x-1)*z); q_hi := format('%s संख्याओं का औसत %s। %s हटाने पर नया औसत?',x,y,y+(x-1)*z); answer := (y-z); wrong := ARRAY[y+z,y,y-2*z]::numeric[]; ex_en := format('Removed value exceeds old mean by %s; divide excess by %s.',(x-1)*z,x-1); ex_hi := format('हटाया मान औसत से %s अधिक; अतिरिक्त को %s से भाग दें।',(x-1)*z,x-1);
WHEN 'qa_discount_reverse' THEN
x:=100*(5+a%20);y:=(ARRAY[10,20,25,50])[1+b%4];
 q_en := format('After a %s%% discount, price is ₹%s. Marked price (₹)?',y,x*(100-y)/100); q_hi := format('%s%% छूट के बाद मूल्य ₹%s। अंकित मूल्य (₹)?',y,x*(100-y)/100); answer := (x); wrong := ARRAY[x*(100-y)/100,x*(100-y)/100+x*y/200,x+x*y/100]::numeric[]; ex_en := format('Sale price is %s%% of marked price; reverse the percentage.',100-y); ex_hi := format('विक्रय मूल्य अंकित मूल्य का %s%% है; उलटा प्रतिशत लगाएँ।',100-y);
WHEN 'qa_successive_discounts' THEN
x:=(ARRAY[10,20,25])[1+a%3];y:=(ARRAY[10,20,40])[1+b%3];
 q_en := format('Two successive discounts of %s%% and %s%%. Equivalent single discount (%%)?',x,y); q_hi := format('क्रमशः %s%% और %s%% छूट। समतुल्य एकल छूट (%%)?',x,y); answer := (x+y-x*y/100.0); wrong := ARRAY[x+y,x+y+x*y/100.0,abs(x-y)]::numeric[]; ex_en := format('Use a+b−ab/100: %s + %s − product/100.',x,y); ex_hi := format('a+b−ab/100: %s + %s − गुणनफल/100।',x,y);
WHEN 'qa_profit_percent' THEN
x:=100*(3+a%20);y:=(ARRAY[10,15,20,25,50])[1+b%5];
 q_en := format('Cost ₹%s, selling price ₹%s. Profit percentage?',x,x*(100+y)/100); q_hi := format('क्रय मूल्य ₹%s, विक्रय मूल्य ₹%s। लाभ प्रतिशत?',x,x*(100+y)/100); answer := (y); wrong := ARRAY[y+5,y/2.0,100+y]::numeric[]; ex_en := format('Profit = %s; divide by cost and multiply by 100.',x*y/100); ex_hi := format('लाभ = %s; क्रय मूल्य से भाग देकर 100 से गुणा।',x*y/100);
WHEN 'qa_si_principal' THEN
x:=1000*(2+a%8);y:=(ARRAY[5,10,20])[1+b%3];z:=2+c%4;
 q_en := format('Simple interest ₹%s in %s years at %s%% p.a. Principal (₹)?',x*y*z/100,z,y); q_hi := format('साधारण ब्याज ₹%s, %s वर्षों में %s%% वार्षिक दर पर। मूलधन (₹)?',x*y*z/100,z,y); answer := (x); wrong := ARRAY[x/2,x*2,x+x/10]::numeric[]; ex_en := format('Principal = interest × 100/(%s × %s).',z,y); ex_hi := format('मूलधन = ब्याज × 100/(%s × %s)।',z,y);
WHEN 'qa_work_rate_reverse' THEN
x:=2+a%9;y:=2+b%3;
 q_en := format('A and B together take %s days. A alone takes %s days. B alone (days)?',x*y,x*(y+1)); q_hi := format('A और B साथ %s दिन, A अकेला %s दिन। B अकेला कितने दिन?',x*y,x*(y+1)); answer := (x*y*(y+1)); wrong := ARRAY[x*(y+1),x*y,x*y*(y+1)+x]::numeric[]; ex_en := format('Subtract A''s rate from joint rate; invert.'); ex_hi := format('संयुक्त दर से A की दर घटाकर व्युत्क्रम लें।');
WHEN 'qa_pipes_two_inlets' THEN
x:=2+a%8;y:=2+b%3;
 q_en := format('Two pipes fill a tank in %s and %s hours. Together (hours)?',x*(y+1),x*y*(y+1)); q_hi := format('दो पाइप टंकी %s और %s घंटे में भरते हैं। साथ में कितने घंटे?',x*(y+1),x*y*(y+1)); answer := (x*y); wrong := ARRAY[x*(y+1),x*y+1,x*y-1]::numeric[]; ex_en := format('Add the two filling rates and invert.'); ex_hi := format('दोनों भरने की दरें जोड़कर व्युत्क्रम लें।');
WHEN 'qa_relative_train' THEN
x:=5*(2+a%5);y:=5*(2+b%5);z:=4+c%7;
 q_en := format('Two trains of combined length %s m move oppositely at %s and %s km/h. Crossing time (s)?',(x+y)*z,x*18/5,y*18/5); q_hi := format('दो रेलगाड़ियों की कुल लंबाई %s मीटर; विपरीत दिशा में गति %s और %s किमी/घंटा। पार करने का समय (सेकंड)?',(x+y)*z,x*18/5,y*18/5); answer := (z); wrong := ARRAY[z+2,z*2,z-2]::numeric[]; ex_en := format('Add speeds; relative speed is %s m/s.',x+y); ex_hi := format('गतियाँ जोड़ें; सापेक्ष गति %s मी/से।',x+y);
WHEN 'qa_train_platform' THEN
x:=5*(2+a%6);y:=4+b%8;z:=3+c%7;
 q_en := format('A %s m train crosses a %s m platform at %s km/h. Time (s)?',x*y,x*z,x*18/5); q_hi := format('%s मीटर रेलगाड़ी %s मीटर प्लेटफॉर्म को %s किमी/घंटा पर पार करती है। समय (सेकंड)?',x*y,x*z,x*18/5); answer := (y+z); wrong := ARRAY[y,z,y+z+2]::numeric[]; ex_en := format('Total distance is %s m; divide by %s m/s.',x*(y+z),x); ex_hi := format('कुल दूरी %s मीटर; %s मी/से से भाग।',x*(y+z),x);
WHEN 'qa_boat_stream' THEN
x:=9+a%15;y:=2+b%6;
 q_en := format('Downstream %s km/h, upstream %s km/h. Stream speed (km/h)?',x+y,x-y); q_hi := format('अनुप्रवाह %s किमी/घंटा, प्रतिप्रवाह %s किमी/घंटा। धारा की गति?',x+y,x-y); answer := (y); wrong := ARRAY[2*y,x,y+1]::numeric[]; ex_en := format('Half the difference: (%s−%s)/2.',x+y,x-y); ex_hi := format('अंतर का आधा: (%s−%s)/2।',x+y,x-y);
WHEN 'qa_alligation' THEN
x:=10*(2+a%6);y:=5*(1+b%5);z:=2+c%4;w:=3+d%10;
 q_en := format('Mix ₹%s/kg and ₹%s/kg goods to get ₹%s/kg. If cheaper quantity is %s kg, dearer quantity (kg)?',x,x+(z+1)*y,x+y,z*w); q_hi := format('₹%s/किग्रा और ₹%s/किग्रा की वस्तुएँ मिलाकर ₹%s/किग्रा बनानी हैं। सस्ती वस्तु %s किग्रा है; महँगी कितनी (किग्रा)?',x,x+(z+1)*y,x+y,z*w); answer := w; wrong := ARRAY[z*w,(z+1)*w,2*w]::numeric[]; ex_en := format('Alligation ratio cheaper:dearer = %s:1.',z); ex_hi := format('मिश्रण अनुपात सस्ती:महँगी = %s:1।',z);
WHEN 'qa_partnership_time' THEN
x:=1000*(2+a%7);y:=2+b%3;z:=100*(3+c%7);
 q_en := format('A invests ₹%s for %s months; B invests ₹%s for %s months. Profit ₹%s. A''s share (₹)?',x,2*y,2*x,3*y,4*z); q_hi := format('A ₹%s को %s महीने; B ₹%s को %s महीने लगाता है। लाभ ₹%s। A का हिस्सा (₹)?',x,2*y,2*x,3*y,4*z); answer := (z); wrong := ARRAY[2*z,3*z,4*z]::numeric[]; ex_en := format('Capital × months gives 1:3; A gets one quarter.'); ex_hi := format('पूँजी × महीने का अनुपात 1:3; A को चौथाई।');
WHEN 'qa_age_future' THEN
x:=2+a%4;y:=x+2+b%4;z:=4+c%5;w:=2+d%6;
 q_en := format('Present ages A:B = %s:%s. B is %s years older. A''s age after %s years?',x,y,(y-x)*z,w); q_hi := format('वर्तमान आयु A:B = %s:%s। B %s वर्ष बड़ा। %s वर्ष बाद A की आयु?',x,y,(y-x)*z,w); answer := (x*z+w); wrong := ARRAY[x*z,y*z+w,x*z-w]::numeric[]; ex_en := format('One ratio part = %s years; then add %s.',z,w); ex_hi := format('एक अनुपात भाग = %s वर्ष; फिर %s जोड़ें।',z,w);
WHEN 'qa_simultaneous_sum' THEN
x:=5+a%14;y:=2+b%4;
 q_en := format('If x+y = %s and x−y = %s, find x.',x+y,x-y); q_hi := format('यदि x+y = %s और x−y = %s, तो x ज्ञात करें।',x+y,x-y); answer := (x); wrong := ARRAY[y,2*x,x+y]::numeric[]; ex_en := format('Add the equations and divide by 2.'); ex_hi := format('समीकरण जोड़कर 2 से भाग दें।');
WHEN 'qa_algebra_cubic' THEN
x:=3+a%5;
 q_en := format('If x+1/x = %s, find x³+1/x³.',x); q_hi := format('यदि x+1/x = %s, तो x³+1/x³ ज्ञात करें।',x); answer := (x*x*x-3*x); wrong := ARRAY[x*x*x,x*x*x+3*x,x*x-2]::numeric[]; ex_en := format('Use t³−3t with t=%s.',x); ex_hi := format('t=%s रखकर t³−3t लें।',x);
WHEN 'qa_quadratic_discriminant' THEN
x:=2+a%6;y:=x+1+b%5;
 q_en := format('Discriminant of x² − %sx + %s = 0?',x+y,x*y); q_hi := format('x² − %sx + %s = 0 का विविक्तकर?',x+y,x*y); answer := ((y-x)^2); wrong := ARRAY[(x+y)^2,x*y,y-x]::numeric[]; ex_en := format('D = b²−4ac = (%s−%s)².',y,x); ex_hi := format('D = b²−4ac = (%s−%s)²।',y,x);
WHEN 'qa_polygon_angles' THEN
x:=4+a%9;
 q_en := format('Sum of interior angles of a %s-sided polygon (degrees)?',x); q_hi := format('%s भुजाओं वाले बहुभुज के अंतःकोणों का योग (डिग्री)?',x); answer := ((x-2)*180); wrong := ARRAY[x*180,(x-1)*180,(x-2)*90]::numeric[]; ex_en := format('Use (n−2) × 180 with n=%s.',x); ex_hi := format('n=%s रखकर (n−2) × 180 लें।',x);
WHEN 'qa_rhombus_area' THEN
x:=2*(4+a%12);y:=2*(3+b%9);
 q_en := format('Rhombus diagonals %s cm and %s cm. Area (cm²)?',x,y); q_hi := format('समचतुर्भुज के विकर्ण %s और %s सेमी। क्षेत्रफल (सेमी²)?',x,y); answer := (x*y/2); wrong := ARRAY[x*y,x+y,2*x*y]::numeric[]; ex_en := format('Area = half the product of diagonals.'); ex_hi := format('क्षेत्रफल = विकर्णों के गुणनफल का आधा।');
WHEN 'qa_cylinder_volume' THEN
x:=7*(1+a%2);y:=2+b%8;
 q_en := format('Cylinder radius %s cm, height %s cm. Volume (cm³), using π=22/7?',x,y); q_hi := format('बेलन की त्रिज्या %s सेमी, ऊँचाई %s सेमी। π=22/7 लेकर आयतन (सेमी³)?',x,y); answer := (22*x*x*y/7); wrong := ARRAY[22*x*y/7,22*x*x/7,44*x*x*y/7]::numeric[]; ex_en := format('Volume = πr²h; cancel 7 first.'); ex_hi := format('आयतन = πr²h; पहले 7 काटें।');
WHEN 'qa_di_share' THEN
x:=10*(4+a%15);y:=(ARRAY[1,3,4,7])[1+b%4];
 q_en := format('Sales: A %s units, B %s units. A''s share of total (%%)?',x,x*(y-1)+x); q_hi := format('बिक्री: A %s इकाई, B %s इकाई। कुल में A का प्रतिशत हिस्सा?',x,x*(y-1)+x); answer := (round(100.0/(1+y),2)); wrong := ARRAY[round(100.0*y/(1+y),2),100/y::numeric,round(100.0/(1+y),2)+5]::numeric[]; ex_en := format('Total is %s times A; divide 100 by %s (round to 2 decimals).',1+y,1+y); ex_hi := format('कुल A का %s गुना; 100 को %s से भाग (दो दशमलव)।',1+y,1+y);
WHEN 'vr_reverse_rank' THEN
x:=6+a%24;y:=4+b%15;
 q_en := format('In a row of %s people, A ranks %s from left. Rank from right?',x+y,x); q_hi := format('%s व्यक्तियों की पंक्ति में A बाएँ से %s है। दाएँ से क्रम?',x+y,x); answer := (y+1); wrong := ARRAY[y,x,x+y]::numeric[]; ex_en := format('Right rank = total − left rank + 1.'); ex_hi := format('दायाँ क्रम = कुल − बायाँ क्रम + 1।');
WHEN 'vr_mirror_position' THEN
x:=2+a%22;
 q_en := format('A letter is at alphabet position %s from A. Position from Z?',x); q_hi := format('अक्षर A से %sवें स्थान पर है। Z से स्थान?',x); answer := (27-x); wrong := ARRAY[26-x,28-x,x]::numeric[]; ex_en := format('Positions from opposite ends sum to 27.'); ex_hi := format('विपरीत सिरों से स्थानों का योग 27 है।');
WHEN 'vr_number_analogy_cube' THEN
x:=2+a%6;y:=x+1+b%3;
 q_en := format('Rule: cube the number and subtract 1. %s : %s :: %s : ?',x,x*x*x-1,y); q_hi := format('नियम: घन लेकर 1 घटाएँ। %s : %s :: %s : ?',x,x*x*x-1,y); answer := (y*y*y-1); wrong := ARRAY[y*y*y,y*y+1,y*y*y+1]::numeric[]; ex_en := format('Apply %s³−1.',y); ex_hi := format('%s³−1 लें।',y);
WHEN 'vr_classification_square' THEN
x:=4+a%8;y:=1+b%3;
 answer := (x+2)^2+y; wrong := ARRAY[x*x,(x+1)^2,(x+3)^2]::numeric[];
 SELECT array_agg(v ORDER BY md5(p_seed||':stem:'||v::text),v) INTO wrong
 FROM unnest(wrong||ARRAY[answer]) v;
 q_en:=format('Which is not a perfect square: %s, %s, %s, %s?',wrong[1],wrong[2],wrong[3],wrong[4]);
 q_hi:=format('कौन पूर्ण वर्ग नहीं है: %s, %s, %s, %s?',wrong[1],wrong[2],wrong[3],wrong[4]);
 ex_en:='The non-square lies between consecutive squares; the others are squares.';
 ex_hi:='अपूर्ण वर्ग दो क्रमागत वर्गों के बीच है; अन्य पूर्ण वर्ग हैं।';
WHEN 'vr_coded_sum' THEN
x:=1+a%10;y:=2+b%9;z:=3+c%8;
 q_en := format('A=1, B=2, … Z=26. Sum of positions of letters %s%s%s?',substr(alphabet,x,1),substr(alphabet,y,1),substr(alphabet,z,1)); q_hi := format('A=1, B=2, … Z=26। अक्षर %s%s%s के स्थानों का योग?',substr(alphabet,x,1),substr(alphabet,y,1),substr(alphabet,z,1)); answer := (x+y+z); wrong := ARRAY[x+y+z+1,x+y,x+y+z-1]::numeric[]; ex_en := format('Add positions %s + %s + %s.',x,y,z); ex_hi := format('स्थान जोड़ें %s + %s + %s।',x,y,z);
WHEN 'vr_direction_return' THEN
x:=3+a%18;y:=2+b%12;
 q_en := format('Walk %s m east, %s m north, then %s m west. Distance from start (m)?',x,y,x); q_hi := format('%s मीटर पूर्व, %s मीटर उत्तर, फिर %s मीटर पश्चिम। प्रारंभ से दूरी (मीटर)?',x,y,x); answer := (y); wrong := ARRAY[x+y,2*x+y,y+1]::numeric[]; ex_en := format('East and west cancel, leaving %s m north.',y); ex_hi := format('पूर्व और पश्चिम कटते हैं; %s मीटर उत्तर शेष।',y);
WHEN 'vr_calendar_back' THEN
x:=1+a%7;y:=10+b%60;
 q_en := format('Today is weekday %s (Mon=1, Sun=7). Weekday number %s days ago?',x,y); q_hi := format('आज वार क्रमांक %s है (सोम=1, रवि=7)। %s दिन पहले वार क्रमांक?',x,y); answer := (((x-1-y)%7+7)%7+1); wrong := ARRAY[((x-y)%7+7)%7+1,((x-2-y)%7+7)%7+1,((x+1-y)%7+7)%7+1]::numeric[]; ex_en := format('Subtract %s days modulo 7.',y); ex_hi := format('%s दिन घटाकर 7 के चक्र में लें।',y);
WHEN 'vr_clock_duration' THEN
x:=1+a%7;y:=(ARRAY[5,10,15,20,25])[1+b%5];z:=1+c%3;
 q_en := format('From %s:%s AM to %s:%s AM, elapsed minutes?',x,lpad(y::text,2,'0'),x+z,lpad((y+15)::text,2,'0')); q_hi := format('सुबह %s:%s से %s:%s तक कितने मिनट?',x,lpad(y::text,2,'0'),x+z,lpad((y+15)::text,2,'0')); answer := (60*z+15); wrong := ARRAY[60*z,60*z-15,60*z+30]::numeric[]; ex_en := format('Whole hours contribute %s min; add 15.',60*z); ex_hi := format('पूरे घंटों के %s मिनट; 15 जोड़ें।',60*z);
WHEN 'vr_set_union' THEN
x:=8+a%20;y:=8+b%20;z:=2+c%9;
 q_en := format('Group A has %s members, B has %s, and %s belong to both. Number in at least one group?',x+z,y+z,z); q_hi := format('समूह A में %s सदस्य, B में %s, दोनों में %s। कम से कम एक समूह में कितने?',x+z,y+z,z); answer := (x+y+z); wrong := ARRAY[x+y,x+y+2*z,x+y+3*z]::numeric[]; ex_en := format('Union = A+B−intersection.'); ex_hi := format('संघ = A+B−प्रतिच्छेद।');
WHEN 'vr_rank_change' THEN
x:=10+a%20;y:=2+b%6;z:=3+c%10;
 q_en := format('A is %s from left in a row of %s. Moves %s places toward left. New rank from right?',x,x+z,y); q_hi := format('A बाएँ से %sवें स्थान पर है; कुल %s व्यक्ति। %s स्थान बाएँ चलता है। नया दायाँ क्रम?',x,x+z,y); answer := (z+y+1); wrong := ARRAY[z+1,z+y,z+y+2]::numeric[]; ex_en := format('New left rank = %s; right rank is total minus that plus 1.',x-y); ex_hi := format('नया बायाँ क्रम = %s; कुल में से घटाकर 1 जोड़ें।',x-y);
WHEN 'vr_operator_reverse' THEN
x:=4+a%11;y:=2+b%6;z:=2+c%5;
 q_en := format('If + means ÷ and × means +, evaluate %s + %s × %s using usual precedence after substitution.',x*y,y,z); q_hi := format('यदि + का अर्थ ÷ और × का अर्थ + है, तो चिह्न बदलकर सामान्य क्रम से %s + %s × %s हल करें।',x*y,y,z); answer := (x+z); wrong := ARRAY[x*z,x+z+1,x+z-1]::numeric[]; ex_en := format('Replace signs: %s ÷ %s + %s.',x*y,y,z); ex_hi := format('चिह्न बदलें: %s ÷ %s + %s।',x*y,y,z);
WHEN 'vr_linear_positions' THEN
x:=7+a%14;y:=2+b%5;z:=2+c%5;
 q_en := format('A is at position %s from left. B is %s positions right of A. C is %s positions left of B. C''s left position?',x,y,z); q_hi := format('A बाएँ से %sवें स्थान पर। B, A से %s स्थान दाएँ। C, B से %s स्थान बाएँ। C का बायाँ क्रम?',x,y,z); answer := (x+y-z); wrong := ARRAY[x+y+z,x-y+z,x+y-z+1]::numeric[]; ex_en := format('Move right then left: %s + %s − %s.',x,y,z); ex_hi := format('दाएँ फिर बाएँ: %s + %s − %s।',x,y,z);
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
       AND (p_template <> 'clock_angle' OR n BETWEEN 0 AND 180)
       AND (p_template NOT IN ('qa_divisibility','qa_unit_digit') OR n BETWEEN 0 AND 9)
     GROUP BY n ORDER BY min(ord) LIMIT 3
   ) s;
 END IF;
 raw_options := array_append(raw_options,correct_text);
 IF raw_options IS NULL OR cardinality(raw_options)<>4 OR (SELECT count(DISTINCT v) FROM unnest(raw_options) v)<>4
    OR NULLIF(trim(q_en),'') IS NULL OR NULLIF(trim(q_hi),'') IS NULL OR NULLIF(trim(ex_en),'') IS NULL OR NULLIF(trim(ex_hi),'') IS NULL THEN
   RAISE EXCEPTION 'Invalid question for %',p_template;
 END IF;
 SELECT jsonb_agg(jsonb_build_object('letter',o.letter,'text_en',split_part(o.v,' / ',1),'text_hi',CASE WHEN strpos(o.v,' / ')>0 THEN split_part(o.v,' / ',2) ELSE o.v END) ORDER BY o.letter),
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

REVOKE ALL ON FUNCTION public._knockout_archive_v3_templates(),public._knockout_archive_v3_question(text,text) FROM PUBLIC,anon,authenticated;
CREATE OR REPLACE FUNCTION public._knockout_snapshot_digest(p_questions jsonb)
RETURNS text LANGUAGE sql IMMUTABLE SET search_path=pg_catalog AS $digest$
 SELECT encode(sha256(convert_to(p_questions::text,'UTF8')),'hex')
$digest$;

CREATE OR REPLACE FUNCTION public._knockout_v3_restore(p_seed text,p_manifest jsonb,p_digest text)
RETURNS jsonb LANGUAGE plpgsql IMMUTABLE SET search_path=public,pg_catalog AS $restore$
DECLARE v_questions jsonb;
BEGIN
 IF p_seed IS NULL OR p_manifest IS NULL OR jsonb_typeof(p_manifest)<>'array'
    OR jsonb_array_length(p_manifest)<>15 OR p_digest IS NULL THEN
   RAISE EXCEPTION 'Invalid Knockout archive manifest';
 END IF;
 SELECT jsonb_agg(public._knockout_archive_v3_question(q->>0,p_seed||(q->>1)) ORDER BY ord)
 INTO v_questions FROM jsonb_array_elements(p_manifest) WITH ORDINALITY a(q,ord);
 IF public._knockout_snapshot_digest(v_questions) IS DISTINCT FROM p_digest THEN
   RAISE EXCEPTION 'Knockout archive integrity mismatch';
 END IF;
 RETURN v_questions;
END;
$restore$;

CREATE OR REPLACE FUNCTION public._knockout_v3_build_seeded_set(p_seed text,p_rating integer,p_excluded text[] DEFAULT ARRAY[]::text[])
RETURNS jsonb LANGUAGE plpgsql STABLE SET search_path=public,pg_catalog AS $$
DECLARE
 easy_target integer;
 hard_target integer;
 subjects text[] := ARRAY['SM','QA','VR'];
 quotas integer[] := ARRAY[5,6,4];
 selected text[] := ARRAY[]::text[];
 seen text[] := COALESCE(p_excluded,ARRAY[]::text[]);
 items jsonb := '[]'::jsonb;
 output jsonb;
 tpl record; q jsonb; s integer; j integer; k integer;
 requested text; diff_order text[];
 seed_i text;
BEGIN
 easy_target := CASE WHEN p_rating<=200 THEN 7 WHEN p_rating<400 THEN 6 WHEN p_rating<600 THEN 4
 WHEN p_rating<800 THEN 3 WHEN p_rating<1250 THEN 2 WHEN p_rating<1800 THEN 1 ELSE 0 END;
 hard_target := CASE WHEN p_rating<=200 THEN 1 WHEN p_rating<400 THEN 2 WHEN p_rating<600 THEN 3
 WHEN p_rating<1000 THEN 4 WHEN p_rating<1500 THEN 5 WHEN p_rating<2100 THEN 6 ELSE 7 END;
 -- Seeded difficulty slots distribute exact difficulty quotas across categories.
 SELECT array_agg(d ORDER BY md5(p_seed||':difficulty:'||i::text)) INTO diff_order
 FROM (SELECT i,CASE WHEN i<=easy_target THEN 'easy' WHEN i>15-hard_target THEN 'hard' ELSE 'medium' END AS d FROM generate_series(1,15) i) v;
 -- Each subject has enough distinct templates per difficulty to meet the standard allocation.
 -- Fail closed if a registry change ever violates this invariant.
 k:=0;
 FOR s IN 1..3 LOOP
  FOR j IN 1..quotas[s] LOOP
   k:=k+1; requested:=diff_order[k];
   SELECT * INTO tpl FROM public._knockout_archive_v3_templates() t
     WHERE t.subject_code=subjects[s] AND t.difficulty=requested AND NOT(t.template_id=ANY(selected))
       AND NOT (t.template_id=ANY(COALESCE((SELECT disabled_templates FROM public.knockout_v2_config WHERE singleton),ARRAY[]::text[])))
     ORDER BY CASE WHEN t.difficulty=requested THEN 0 WHEN t.difficulty='medium' THEN 1 ELSE 2 END,
       md5(p_seed||':template:'||k||':'||t.template_id)
     LIMIT 1;
   IF NOT FOUND OR tpl.difficulty<>requested THEN RAISE EXCEPTION 'Insufficient distinct templates for %/%',subjects[s],requested; END IF;
   selected:=array_append(selected,tpl.template_id);
   q:=NULL;
   FOR attempt IN 1..24 LOOP
     seed_i:=p_seed||':'||k||':'||attempt;
     q:=public._knockout_archive_v3_question(tpl.template_id,seed_i);
     IF NOT ((q->>'fingerprint')=ANY(seen)) THEN EXIT; END IF;
     q:=NULL;
   END LOOP;
   IF q IS NULL THEN
     -- Small finite template spaces can be exhausted by recent history.
     -- Never duplicate a question within this match; templates already unique.
     seed_i:=p_seed||':relaxed:'||k;
     q:=public._knockout_archive_v3_question(tpl.template_id,seed_i);
   END IF;
   seen:=array_append(seen,q->>'fingerprint');
   items:=items||jsonb_build_array(q||jsonb_build_object('_seed_suffix',substr(seed_i,length(p_seed)+1)));
  END LOOP;
 END LOOP;
 IF (SELECT sum((v->>'estimated_seconds')::integer) FROM jsonb_array_elements(items) v)>120 THEN
   RAISE EXCEPTION 'Generated match exceeds reference time budget';
 END IF;
 SELECT jsonb_agg(v ORDER BY md5(p_seed||':order:'||(v->>'template'))) INTO output FROM jsonb_array_elements(items) v;
 RETURN output;
END;
$$;



CREATE OR REPLACE FUNCTION public._knockout_v2_assign()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_catalog AS $$
DECLARE
 v_seed text; v_rating integer; v_p1 integer; v_p2 integer;
 v_recent text[]; v_questions jsonb; v_ids jsonb; v_bot_profile jsonb; v_seeded jsonb; v_manifest jsonb; v_fingerprints text[];
BEGIN
 IF NEW.bank_id IS DISTINCT FROM 'knockout_1v1' OR NEW.status IS DISTINCT FROM 'in_progress'
    OR NOT COALESCE((SELECT enabled FROM public.knockout_v2_config WHERE singleton),false) THEN RETURN NEW; END IF;
 SELECT rating INTO v_p1 FROM public.league_profiles WHERE user_id=NEW.participant_one_id;
 IF NEW.is_virtual_opponent THEN
   SELECT rating,skill_profile INTO v_p2,v_bot_profile FROM public.virtual_opponents WHERE id=NEW.virtual_opponent_id;
 ELSE
   SELECT rating INTO v_p2 FROM public.league_profiles WHERE user_id=NEW.participant_two_id;
 END IF;
 v_rating:=(COALESCE(v_p1,400)+COALESCE(v_p2,v_p1,400))/2;
 SELECT COALESCE(array_agg(DISTINCT f.fingerprint),ARRAY[]::text[]) INTO v_recent
 FROM (
   (SELECT m.id FROM public.league_matches m WHERE m.participant_one_id=NEW.participant_one_id OR m.participant_two_id=NEW.participant_one_id ORDER BY m.created_at DESC LIMIT 20)
   UNION
   (SELECT m.id FROM public.league_matches m WHERE NEW.participant_two_id IS NOT NULL AND (m.participant_one_id=NEW.participant_two_id OR m.participant_two_id=NEW.participant_two_id) ORDER BY m.created_at DESC LIMIT 20)
 ) recent JOIN public.knockout_v2_match_sets s ON s.match_id=recent.id
 CROSS JOIN LATERAL unnest(COALESCE(s.question_fingerprints,ARRAY(SELECT q->>'fingerprint' FROM jsonb_array_elements(s.questions) q))) f(fingerprint);
 v_seed:=gen_random_uuid()::text||gen_random_uuid()::text;
 v_seeded:=public._knockout_v3_build_seeded_set(v_seed,v_rating,v_recent);
 SELECT jsonb_agg(q-'_seed_suffix' ORDER BY ord),
        jsonb_agg(jsonb_build_array(q->>'template',q->>'_seed_suffix') ORDER BY ord),
        array_agg(q->>'fingerprint' ORDER BY ord)
 INTO v_questions,v_manifest,v_fingerprints
 FROM jsonb_array_elements(v_seeded) WITH ORDINALITY a(q,ord);
 SELECT jsonb_agg('kv2_'||NEW.id::text||'_'||(ord-1)::text ORDER BY ord)
 INTO v_ids FROM jsonb_array_elements(v_questions) WITH ORDINALITY a(q,ord);
 NEW.question_ids:=v_ids;
 INSERT INTO public.knockout_v2_match_sets(match_id,generator_version,seed,questions,shared_rating,bot_profile,question_manifest,question_fingerprints,snapshot_digest)
 VALUES(NEW.id,3,v_seed,v_questions,v_rating,v_bot_profile,v_manifest,v_fingerprints,public._knockout_snapshot_digest(v_questions));
 -- Give the full countdown AFTER generating the question set.
 NEW.countdown_ends_at:=clock_timestamp()+interval '3 seconds';
 NEW.started_at:=NEW.countdown_ends_at;
 NEW.ends_at:=NEW.started_at+interval '120 seconds';
 RETURN NEW;
END;
$$;



CREATE OR REPLACE FUNCTION public._knockout_v2_scoring_question(p_match_id uuid,p_question_id text)
RETURNS TABLE(correct_option text,difficulty text)
LANGUAGE sql STABLE SET search_path=public,pg_catalog AS $$
 SELECT q->>'correct_option',q->>'difficulty'
 FROM public.knockout_v2_match_sets s CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN s.archived_at IS NULL THEN s.questions ELSE public._knockout_v3_restore(s.seed,s.question_manifest,s.snapshot_digest) END) WITH ORDINALITY a(q,ord)
 WHERE s.match_id=p_match_id AND p_question_id='kv2_'||p_match_id::text||'_'||(ord-1)::text
 UNION ALL
 SELECT lq.correct_option,lq.difficulty FROM public.league_questions lq
 WHERE lq.id=p_question_id AND lq.bank_id='knockout_1v1'
 AND NOT EXISTS(SELECT 1 FROM public.knockout_v2_match_sets s WHERE s.match_id=p_match_id)
$$;

-- Use the same RPC signature for old clients; include no answer key until completed.
CREATE OR REPLACE FUNCTION public.get_knockout_match_questions_safe(p_match_id UUID)
RETURNS TABLE (
  question_index INTEGER,
  question_id TEXT,
  category TEXT,
  difficulty TEXT,
  statement_en TEXT,
  statement_hi TEXT,
  options_json JSONB,
  correct_option TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_match public.league_matches%ROWTYPE;
BEGIN
  SELECT * INTO v_match FROM public.league_matches WHERE id = p_match_id;
  IF v_match.id IS NULL THEN
    RAISE EXCEPTION 'Match not found.';
  END IF;
  IF v_user_id IS NULL OR (
    v_match.participant_one_id IS DISTINCT FROM v_user_id
    AND v_match.participant_two_id IS DISTINCT FROM v_user_id
    AND NOT public.is_admin()
  ) THEN
    RAISE EXCEPTION 'Unauthorized match access.';
  END IF;
  -- Do not reveal questions during pre-match countdown
  IF v_match.status = 'in_progress' AND clock_timestamp() < COALESCE(v_match.countdown_ends_at, v_match.started_at) THEN
    RETURN;
  END IF;

  IF EXISTS(SELECT 1 FROM public.knockout_v2_match_sets s WHERE s.match_id=p_match_id) THEN
    RETURN QUERY SELECT (a.ord-1)::integer,
      'kv2_'||p_match_id::text||'_'||(a.ord-1)::text,
      a.q->>'category',a.q->>'difficulty',a.q->>'statement_en',a.q->>'statement_hi',
      a.q->'options_json',CASE WHEN v_match.status='completed' THEN a.q->>'correct_option' ELSE NULL END
    FROM public.knockout_v2_match_sets s CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN s.archived_at IS NULL THEN s.questions ELSE public._knockout_v3_restore(s.seed,s.question_manifest,s.snapshot_digest) END) WITH ORDINALITY a(q,ord)
    WHERE s.match_id=p_match_id ORDER BY a.ord;
    RETURN;
  END IF;
  RETURN QUERY
  SELECT
    (ord.ordinality - 1)::INTEGER AS question_index,
    lq.id AS question_id,
    lq.category,
    lq.difficulty,
    tr_en.statement AS statement_en,
    tr_hi.statement AS statement_hi,
    (
      SELECT jsonb_agg(jsonb_build_object(
        'letter', o.option_letter,
        'text_en', o.text_en,
        'text_hi', o.text_hi
      ) ORDER BY o.option_letter)
      FROM public.league_question_options o
      WHERE o.question_id = lq.id
    ) AS options_json,
    CASE WHEN v_match.status = 'completed' THEN lq.correct_option ELSE NULL END AS correct_option
  FROM jsonb_array_elements_text(v_match.question_ids) WITH ORDINALITY AS ord(qid, ordinality)
  JOIN public.league_questions lq ON lq.id = ord.qid
  LEFT JOIN public.league_question_translations tr_en ON tr_en.question_id = lq.id AND tr_en.lang = 'en'
  LEFT JOIN public.league_question_translations tr_hi ON tr_hi.question_id = lq.id AND tr_hi.lang = 'hi'
  ORDER BY ord.ordinality ASC;
END;
$$;

-- A separate result-only endpoint avoids changing the old reader's return type.
CREATE OR REPLACE FUNCTION public.get_knockout_v2_review(p_match_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_catalog AS $$
DECLARE v_match public.league_matches%ROWTYPE; v_result jsonb;
BEGIN
 SELECT * INTO v_match FROM public.league_matches WHERE id=p_match_id;
 IF NOT FOUND OR auth.uid() IS NULL OR
   (auth.uid() IS DISTINCT FROM v_match.participant_one_id AND auth.uid() IS DISTINCT FROM v_match.participant_two_id)
 THEN RAISE EXCEPTION 'Unauthorized match review' USING ERRCODE='42501'; END IF;
 IF v_match.status<>'completed' THEN RETURN '[]'::jsonb; END IF;
 SELECT COALESCE(jsonb_agg(jsonb_build_object('question_id','kv2_'||p_match_id::text||'_'||(ord-1)::text,
 'correct_option',q->>'correct_option','explanation_en',q->>'explanation_en','explanation_hi',q->>'explanation_hi',
 'subject',q->>'subject','topic',q->>'topic','statement_en',q->>'statement_en','statement_hi',q->>'statement_hi','options_json',q->'options_json') ORDER BY ord),'[]'::jsonb)
 INTO v_result FROM public.knockout_v2_match_sets s CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN s.archived_at IS NULL THEN s.questions ELSE public._knockout_v3_restore(s.seed,s.question_manifest,s.snapshot_digest) END) WITH ORDINALITY a(q,ord)
 WHERE s.match_id=p_match_id;
 RETURN v_result;
END;
$$;


-- Deliberately manual, service-role-only, bounded and retention-gated.
-- Archive only after an exact replay comparison, preserving scores, IDs and all answers.
CREATE OR REPLACE FUNCTION public.archive_knockout_v3_completed(p_limit integer DEFAULT 50)
RETURNS TABLE(archived_matches integer,logical_snapshot_bytes_saved bigint)
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_catalog AS $archive$
DECLARE r record; restored jsonb; v_count integer:=0; v_bytes bigint:=0;
BEGIN
 IF p_limit IS NULL OR p_limit NOT BETWEEN 1 AND 100 THEN RAISE EXCEPTION 'Archive limit must be 1 to 100'; END IF;
 FOR r IN SELECT s.match_id,s.seed,s.question_manifest,s.questions,s.snapshot_digest
   FROM public.knockout_v2_match_sets s JOIN public.league_matches m ON m.id=s.match_id
   WHERE s.generator_version=3 AND s.archived_at IS NULL AND m.status='completed'
     AND m.ended_at < clock_timestamp()-interval '30 days'
     AND s.created_at < clock_timestamp()-interval '30 days'
   ORDER BY s.created_at,s.match_id LIMIT p_limit FOR UPDATE OF s,m SKIP LOCKED
 LOOP
   restored:=public._knockout_v3_restore(r.seed,r.question_manifest,r.snapshot_digest);
   IF restored IS DISTINCT FROM r.questions THEN RAISE EXCEPTION 'Archive exact replay failed for %',r.match_id; END IF;
   UPDATE public.knockout_v2_match_sets SET questions='[]'::jsonb,archived_at=clock_timestamp() WHERE match_id=r.match_id;
   v_count:=v_count+1;
   v_bytes:=v_bytes+pg_column_size(r.questions)-pg_column_size('[]'::jsonb);
 END LOOP;
 RETURN QUERY SELECT v_count,v_bytes;
END;
$archive$;
REVOKE ALL ON FUNCTION public._knockout_snapshot_digest(jsonb),public._knockout_v3_restore(text,jsonb,text),public._knockout_v3_build_seeded_set(text,integer,text[]),public.archive_knockout_v3_completed(integer),public._knockout_v2_assign(),public._knockout_v2_scoring_question(uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public._knockout_snapshot_digest(jsonb),public._knockout_v3_restore(text,jsonb,text),public._knockout_v3_build_seeded_set(text,integer,text[]),public._knockout_archive_v3_question(text,text),public._knockout_archive_v3_templates(),public.archive_knockout_v3_completed(integer),public._knockout_v2_scoring_question(uuid,text) TO service_role;
COMMIT;
