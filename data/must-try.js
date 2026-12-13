// 나라별 "가면 꼭 마셔봐야 할 술"
// 검색창에 나라 이름(한국어·영어)이나 도시 이름을 쓰면 이 목록이 뜹니다.
// 홈의 "다음 여행지의 술" 줄도 이 목록을 씁니다.
//
// code: data/countries.js의 나라 숫자 코드
// en: 영어 이름 (검색용), cities: 그 나라 도시·지역 이름 (검색용)
// drinks: { name 이름, local 현지 이름, abv 도수, what 한 줄 설명, id 도감에 있으면 도감 id }
// 도수는 대표적인 제품 기준의 대략적인 값입니다. 2026-12-14 정리, 일부 도수는 판매처·백과사전 자료로 확인.
window.MUST_TRY = [
  { code: "410", en: ["korea", "south korea"], cities: ["서울", "부산", "전주", "안동", "제주", "경주", "고창", "서천", "인천", "대구", "광주"], drinks: [
    { name: "막걸리", local: "Makgeolli", abv: "6%", what: "쌀로 빚은 탁주. 지역마다 맛이 달라 여행지 양조장 막걸리가 별미예요.", id: "makgeolli" },
    { name: "안동소주", local: "Andong Soju", abv: "40~45%", what: "누룩으로 빚어 증류한 전통 소주. 구수하고 깔끔해요.", id: "andong-soju" },
    { name: "청주·약주", local: "Cheongju", abv: "13~16%", what: "맑게 걸러 낸 우리 술. 전과 잘 어울려요.", id: "cheongju" },
    { name: "복분자주", local: "Bokbunja", abv: "13~15%", what: "고창 복분자로 담근 달콤한 과실주.", id: "bokbunja" },
    { name: "문배주", local: "Munbaeju", abv: "40%", what: "배 향이 나는 좁쌀·수수 증류주. 배는 들어가지 않아요.", id: "munbaeju" }
  ] },
  { code: "392", en: ["japan"], cities: ["도쿄", "오사카", "교토", "후쿠오카", "삿포로", "오키나와", "나고야", "고베", "요코하마", "가고시마", "히로시마", "나라", "니가타"], drinks: [
    { name: "사케 (니혼슈)", local: "日本酒", abv: "15~16%", what: "쌀과 누룩으로 빚은 일본 청주. 지역 양조장 술을 골라 마셔 보세요.", id: "sake" },
    { name: "쇼추", local: "焼酎", abv: "25%", what: "고구마·보리·쌀로 만든 증류주. 물이나 얼음에 타서 마셔요.", id: "shochu" },
    { name: "재패니즈 위스키 하이볼", local: "ハイボール", abv: "칵테일", what: "일본 위스키에 탄산수를 탄 하이볼. 이자카야의 기본 한 잔.", id: "japanese-whisky" },
    { name: "우메슈", local: "梅酒", abv: "10~15%", what: "매실을 담가 만든 달콤새콤한 술.", },
    { name: "아와모리", local: "泡盛", abv: "30~43%", what: "오키나와의 쌀 증류주. 오래 숙성한 것은 '쿠스'라고 불러요." }
  ] },
  { code: "156", en: ["china"], cities: ["베이징", "북경", "상하이", "상해", "칭다오", "청도", "광저우", "청두", "시안", "구이양", "항저우", "사오싱"], drinks: [
    { name: "바이주", local: "白酒", abv: "40~53%", what: "수수로 만든 중국 대표 증류주. 마오타이·우량예가 유명해요.", id: "baijiu" },
    { name: "사오싱주 (황주)", local: "绍兴酒", abv: "14~18%", what: "찹쌀로 빚은 황주. 데워서 마시기도 해요.", id: "shaoxing" },
    { name: "칭다오 맥주", local: "青岛啤酒", abv: "4.7%", what: "칭다오에 가면 맥주 박물관과 생맥주 거리를 들러 보세요." }
  ] },
  { code: "158", en: ["taiwan"], cities: ["타이베이", "가오슝", "타이중", "진먼", "타이난"], drinks: [
    { name: "진먼 고량주", local: "金門高粱酒", abv: "38%·58%", what: "진먼섬의 수수 증류주. 58도짜리가 대표예요." },
    { name: "카발란 위스키", local: "Kavalan", abv: "40~58%", what: "타이완 이란현에서 만드는 싱글몰트 위스키." },
    { name: "타이완 맥주", local: "台灣啤酒", abv: "4~5%", what: "야시장 음식과 함께 마시는 가벼운 맥주." }
  ] },
  { code: "704", en: ["vietnam"], cities: ["하노이", "호치민", "다낭", "호이안", "나트랑", "냐짱", "푸꾸옥", "사이공"], drinks: [
    { name: "비아 허이", local: "Bia hơi", abv: "약 3%", what: "그날 만든 생맥주를 길거리 목욕탕 의자에 앉아 마셔요." },
    { name: "르어우 데", local: "Rượu đế", abv: "30~45%", what: "쌀로 만든 베트남 소주. 집집마다 맛이 달라요." }
  ] },
  { code: "764", en: ["thailand"], cities: ["방콕", "치앙마이", "푸켓", "파타야", "끄라비", "코사무이"], drinks: [
    { name: "쌩쏨", local: "SangSom", abv: "40%", what: "당밀로 만든 타이 럼. 콜라나 소다에 타서 마셔요." },
    { name: "라오 카오", local: "เหล้าขาว", abv: "약 30%", what: "쌀로 만든 맑은 증류주. 시골 잔치의 술이에요." },
    { name: "싱하·창 맥주", local: "Singha · Chang", abv: "5%", what: "얼음을 넣어 마시는 태국식 맥주." }
  ] },
  { code: "608", en: ["philippines"], cities: ["마닐라", "세부", "보라카이", "보홀", "팔라완"], drinks: [
    { name: "람바녹", local: "Lambanog", abv: "약 40% 이상", what: "코코넛 꽃 수액을 증류한 술. 과일 맛을 넣은 것도 많아요." },
    { name: "탄두아이 럼", local: "Tanduay", abv: "40%", what: "필리핀 대표 럼. 싸고 부드러워요." },
    { name: "산미구엘 맥주", local: "San Miguel", abv: "5%", what: "필리핀 국민 맥주." }
  ] },
  { code: "356", en: ["india"], cities: ["뭄바이", "델리", "뉴델리", "고아", "방갈로르", "벵갈루루", "자이푸르"], drinks: [
    { name: "페니", local: "Feni", abv: "약 40%", what: "고아 지방의 캐슈 열매(또는 코코넛) 증류주." },
    { name: "인디언 싱글몰트", local: "Amrut · Paul John", abv: "46%", what: "더운 기후에서 빨리 숙성되는 인도 위스키." },
    { name: "킹피셔 맥주", local: "Kingfisher", abv: "4.8%", what: "매운 커리와 함께 마시는 인도 대표 맥주." }
  ] },
  { code: "702", en: ["singapore"], cities: ["싱가포르"], drinks: [
    { name: "싱가포르 슬링", local: "Singapore Sling", abv: "칵테일", what: "래플스 호텔에서 처음 만든 진 칵테일." },
    { name: "타이거 맥주", local: "Tiger", abv: "5%", what: "싱가포르에서 만드는 라거." }
  ] },
  { code: "826", en: ["uk", "united kingdom", "england", "scotland", "britain"], cities: ["런던", "에든버러", "글래스고", "맨체스터", "리버풀", "아일라", "스페이사이드", "인버네스", "옥스퍼드", "케임브리지", "스코틀랜드", "잉글랜드"], drinks: [
    { name: "아일라 싱글몰트", local: "Islay Scotch", abv: "43~46%", what: "피트 연기 향이 강한 스코틀랜드 섬 위스키.", id: "islay-scotch" },
    { name: "스페이사이드 싱글몰트", local: "Speyside Scotch", abv: "40~43%", what: "과일·꿀 향이 부드러운 위스키 성지의 술.", id: "speyside-scotch" },
    { name: "런던 드라이 진", local: "London Dry Gin", abv: "40~47%", what: "주니퍼 향의 진. 진토닉으로 마셔요.", id: "london-gin" },
    { name: "캐스크 에일", local: "Cask Ale", abv: "3.5~5%", what: "펍에서 손 펌프로 따라 주는 미지근하고 부드러운 에일." }
  ] },
  { code: "372", en: ["ireland"], cities: ["더블린", "골웨이", "코크", "킬케니"], drinks: [
    { name: "아이리시 스타우트", local: "Irish Stout", abv: "4.2%", what: "더블린 펍에서 마시는 크리미한 흑맥주.", id: "stout" },
    { name: "아이리시 위스키", local: "Irish Whiskey", abv: "40%", what: "세 번 증류해 부드러운 위스키.", id: "irish-whiskey" },
    { name: "아이리시 커피", local: "Irish Coffee", abv: "칵테일", what: "커피에 위스키와 크림을 올린 따뜻한 한 잔." }
  ] },
  { code: "250", en: ["france"], cities: ["파리", "보르도", "리옹", "마르세유", "니스", "랭스", "디종", "코냑", "노르망디", "브르타뉴", "스트라스부르", "부르고뉴", "샹파뉴", "알자스"], drinks: [
    { name: "샴페인", local: "Champagne", abv: "12%", what: "샹파뉴 지방에서만 만드는 스파클링 와인.", id: "champagne" },
    { name: "보르도 레드", local: "Bordeaux", abv: "13~14%", what: "카베르네·메를로를 섞은 묵직한 레드 와인.", id: "bordeaux" },
    { name: "부르고뉴 피노 누아", local: "Bourgogne", abv: "12.5~13.5%", what: "섬세하고 향이 좋은 레드 와인.", id: "burgundy-pinot" },
    { name: "코냑", local: "Cognac", abv: "40%", what: "코냑 지방의 포도 브랜디.", id: "cognac" },
    { name: "시드르와 칼바도스", local: "Cidre · Calvados", abv: "5% · 40%", what: "노르망디·브르타뉴의 사과주와 사과 브랜디.", id: "cidre" },
    { name: "파스티스", local: "Pastis", abv: "40~45%", what: "마르세유의 아니스 술. 물을 타면 뿌옇게 변해요." }
  ] },
  { code: "276", en: ["germany"], cities: ["베를린", "뮌헨", "쾰른", "함부르크", "프랑크푸르트", "뒤셀도르프", "밤베르크", "바이에른"], drinks: [
    { name: "바이스비어", local: "Weißbier", abv: "5~5.5%", what: "바나나·정향 향이 나는 바이에른 밀맥주.", id: "weissbier" },
    { name: "모젤 리슬링", local: "Mosel Riesling", abv: "8~12%", what: "새콤달콤한 독일 화이트 와인.", id: "riesling" },
    { name: "쾰슈", local: "Kölsch", abv: "4.8%", what: "쾰른에서만 마시는 작은 잔의 가벼운 맥주." },
    { name: "글뤼바인", local: "Glühwein", abv: "약 8~10%", what: "크리스마스 시장에서 파는 따뜻한 향신료 와인." }
  ] },
  { code: "380", en: ["italy"], cities: ["로마", "밀라노", "피렌체", "베네치아", "베니스", "나폴리", "토리노", "시칠리아", "토스카나", "아말피"], drinks: [
    { name: "키안티 클라시코", local: "Chianti Classico", abv: "13%", what: "토스카나의 산지오베제 레드 와인.", id: "chianti" },
    { name: "아페롤 스프리츠", local: "Aperol Spritz", abv: "칵테일", what: "베네치아식 식전주. 주황색 쌉쌀한 칵테일." },
    { name: "리몬첼로", local: "Limoncello", abv: "25~30%", what: "아말피 해안 레몬 껍질로 만든 식후주." },
    { name: "그라파", local: "Grappa", abv: "40%", what: "와인 만들고 남은 포도 껍질로 만든 증류주.", id: "grappa" },
    { name: "프로세코", local: "Prosecco", abv: "11%", what: "가볍고 상큼한 이탈리아 스파클링 와인." }
  ] },
  { code: "724", en: ["spain"], cities: ["마드리드", "바르셀로나", "세비야", "헤레스", "빌바오", "산세바스티안", "발렌시아", "그라나다"], drinks: [
    { name: "피노 셰리", local: "Fino Sherry", abv: "15%", what: "헤레스의 드라이한 주정강화 와인. 타파스와 함께.", id: "sherry" },
    { name: "리오하 레드", local: "Rioja", abv: "13~14%", what: "템프라니요 포도로 만든 스페인 대표 레드 와인." },
    { name: "카바", local: "Cava", abv: "11.5%", what: "바르셀로나 근처에서 만드는 스파클링 와인." },
    { name: "상그리아", local: "Sangría", abv: "칵테일", what: "와인에 과일을 담근 시원한 한 잔." }
  ] },
  { code: "620", en: ["portugal"], cities: ["리스본", "포르투", "마데이라", "신트라"], drinks: [
    { name: "포트 와인", local: "Porto", abv: "19~22%", what: "포르투 강가 와인 저장고에서 시음해 보세요.", id: "port" },
    { name: "비뉴 베르드", local: "Vinho Verde", abv: "9~11%", what: "살짝 탄산이 도는 가벼운 '초록 와인'." },
    { name: "진지냐", local: "Ginjinha", abv: "약 20%", what: "리스본 골목 가게에서 작은 잔으로 마시는 체리 술." }
  ] },
  { code: "528", en: ["netherlands", "holland"], cities: ["암스테르담", "로테르담", "헤이그"], drinks: [
    { name: "예네버르", local: "Jenever", abv: "약 35%", what: "진의 조상. 작은 잔에 넘치게 따라 마셔요." },
    { name: "네덜란드 라거", local: "Dutch Lager", abv: "5%", what: "하이네켄·그롤쉬의 나라." }
  ] },
  { code: "056", en: ["belgium"], cities: ["브뤼셀", "브뤼헤", "안트베르펜", "겐트"], drinks: [
    { name: "트라피스트 맥주", local: "Trappist", abv: "6~10%", what: "수도원에서 만드는 진한 맥주.", id: "trappist" },
    { name: "람빅·괴즈", local: "Lambic · Gueuze", abv: "5~6%", what: "자연 효모로 발효한 새콤한 브뤼셀 맥주." },
    { name: "윗비어", local: "Witbier", abv: "5%", what: "오렌지 껍질과 고수 씨를 넣은 하얀 밀맥주." }
  ] },
  { code: "203", en: ["czech", "czechia", "czech republic"], cities: ["프라하", "플젠", "체스키크룸로프", "브르노", "카를로비바리"], drinks: [
    { name: "체코 필스너", local: "Plzeň Pilsner", abv: "4.4%", what: "필스너가 태어난 플젠의 원조 라거.", id: "pilsner" },
    { name: "베헤로프카", local: "Becherovka", abv: "38%", what: "카를로비바리의 허브 리큐르." },
    { name: "슬리보비체", local: "Slivovice", abv: "45~50%", what: "자두로 만든 독한 증류주." }
  ] },
  { code: "348", en: ["hungary"], cities: ["부다페스트", "토카이", "에게르"], drinks: [
    { name: "토카이 아수", local: "Tokaji Aszú", abv: "약 11%", what: "귀부 포도로 만든 꿀처럼 단 디저트 와인." },
    { name: "팔린카", local: "Pálinka", abv: "37.5% 이상", what: "살구·자두 같은 과일로 만든 증류주." },
    { name: "우니쿰", local: "Unicum", abv: "40%", what: "쌉쌀한 허브 리큐르. 헝가리의 상징 같은 술." }
  ] },
  { code: "300", en: ["greece"], cities: ["아테네", "산토리니", "테살로니키", "크레타", "미코노스"], drinks: [
    { name: "우조", local: "Ouzo", abv: "38~40%", what: "아니스 향 술. 물을 타면 하얗게 변해요.", id: "ouzo" },
    { name: "레치나", local: "Retsina", abv: "약 12%", what: "소나무 송진 향을 입힌 화이트 와인." },
    { name: "치푸로", local: "Tsipouro", abv: "약 40%", what: "포도 찌꺼기로 만든 증류주. 안주와 함께 나와요." }
  ] },
  { code: "616", en: ["poland"], cities: ["바르샤바", "크라쿠프", "그단스크"], drinks: [
    { name: "주브로브카", local: "Żubrówka", abv: "37.5~40%", what: "들소풀 한 줄기를 넣은 보드카. 사과주스에 타 마셔요.", id: "vodka" },
    { name: "미드 (꿀술)", local: "Miód pitny", abv: "약 13~18%", what: "꿀로 빚은 폴란드 전통 술." }
  ] },
  { code: "268", en: ["georgia"], cities: ["트빌리시", "카헤티", "바투미"], drinks: [
    { name: "크베브리 와인", local: "Qvevri Wine", abv: "약 12~13%", what: "땅에 묻은 항아리에서 발효하는 8천 년 전통 와인. 유네스코 무형유산." },
    { name: "차차", local: "Chacha", abv: "40~60%", what: "포도 찌꺼기로 만든 조지아식 브랜디." }
  ] },
  { code: "792", en: ["turkey", "turkiye", "türkiye"], cities: ["이스탄불", "앙카라", "카파도키아", "안탈리아", "이즈미르"], drinks: [
    { name: "라크", local: "Rakı", abv: "40~50%", what: "아니스 술. 물을 타 '사자의 젖'처럼 하얗게 마셔요." },
    { name: "에페스 맥주", local: "Efes", abv: "5%", what: "튀르키예 대표 라거." }
  ] },
  { code: "840", en: ["usa", "america", "united states", "us"], cities: ["뉴욕", "로스앤젤레스", "LA", "샌프란시스코", "라스베이거스", "시카고", "하와이", "시애틀", "켄터키", "루이빌", "내슈빌", "나파", "포틀랜드", "보스턴", "뉴올리언스", "캘리포니아"], drinks: [
    { name: "버번", local: "Bourbon", abv: "40~50%", what: "켄터키 옥수수 위스키. 버번 트레일 양조장 투어가 유명해요.", id: "bourbon" },
    { name: "나파 카베르네 소비뇽", local: "Napa Cabernet", abv: "14~15%", what: "캘리포니아 나파 밸리의 진한 레드 와인.", id: "napa-cab" },
    { name: "아메리칸 IPA", local: "American IPA", abv: "6~7%", what: "홉 향이 진한 미국 크래프트 맥주.", id: "ipa" }
  ] },
  { code: "484", en: ["mexico"], cities: ["멕시코시티", "칸쿤", "과달라하라", "오악사카", "할리스코", "테킬라", "툴룸"], drinks: [
    { name: "데킬라", local: "Tequila", abv: "38~40%", what: "할리스코의 블루 아가베 증류주. 테킬라 마을이 따로 있어요.", id: "tequila" },
    { name: "메스칼", local: "Mezcal", abv: "40~48%", what: "오악사카의 훈연 향 아가베 술.", id: "mezcal" },
    { name: "미첼라다", local: "Michelada", abv: "칵테일", what: "맥주에 라임·소금·매운 소스를 넣은 한 잔." },
    { name: "풀케", local: "Pulque", abv: "약 4~7%", what: "아가베 수액을 발효한 걸쭉한 전통주." }
  ] },
  { code: "192", en: ["cuba"], cities: ["아바나", "바라데로"], drinks: [
    { name: "쿠바 럼", local: "Ron Cubano", abv: "40%", what: "가볍고 깔끔한 쿠바식 럼.", id: "rum" },
    { name: "모히토와 다이키리", local: "Mojito · Daiquirí", abv: "칵테일", what: "아바나에서 태어난 럼 칵테일." }
  ] },
  { code: "388", en: ["jamaica"], cities: ["킹스턴", "몬테고베이"], drinks: [
    { name: "자메이칸 럼", local: "Jamaican Rum", abv: "40~63%", what: "향이 진하고 '펑키'한 럼.", id: "rum" },
    { name: "레드 스트라이프", local: "Red Stripe", abv: "4.7%", what: "자메이카 대표 라거." }
  ] },
  { code: "076", en: ["brazil"], cities: ["상파울루", "리우데자네이루", "리우", "살바도르"], drinks: [
    { name: "카샤사", local: "Cachaça", abv: "38~48%", what: "사탕수수즙으로 만든 브라질 증류주.", id: "cachaca" },
    { name: "카이피리냐", local: "Caipirinha", abv: "칵테일", what: "카샤사에 라임과 설탕을 넣은 국민 칵테일." }
  ] },
  { code: "604", en: ["peru"], cities: ["리마", "쿠스코", "아레키파"], drinks: [
    { name: "피스코 사워", local: "Pisco Sour", abv: "칵테일", what: "피스코에 라임·달걀흰자를 넣은 페루 국민 칵테일.", id: "pisco" },
    { name: "치차 데 호라", local: "Chicha de jora", abv: "약 1~3%", what: "옥수수로 빚은 안데스 전통 발효주." }
  ] },
  { code: "152", en: ["chile"], cities: ["산티아고", "발파라이소"], drinks: [
    { name: "피스코", local: "Pisco", abv: "35~40%", what: "칠레식 포도 브랜디. 콜라에 타면 '피스콜라'.", id: "pisco" },
    { name: "카르메네르", local: "Carménère", abv: "13~14%", what: "칠레에서 다시 찾은 포도로 만든 레드 와인." }
  ] },
  { code: "032", en: ["argentina"], cities: ["부에노스아이레스", "멘도사", "코르도바", "살타"], drinks: [
    { name: "말벡", local: "Malbec", abv: "13.5~14.5%", what: "멘도사의 진한 레드 와인. 아사도(고기구이)와 함께.", id: "malbec" },
    { name: "페르넷 콘 코카", local: "Fernet con Coca", abv: "칵테일", what: "쌉쌀한 페르넷에 콜라를 탄 아르헨티나 국민 한 잔." },
    { name: "토론테스", local: "Torrontés", abv: "약 13%", what: "꽃향이 화사한 아르헨티나 화이트 와인." }
  ] },
  { code: "036", en: ["australia"], cities: ["시드니", "멜버른", "브리즈번", "퍼스", "애들레이드", "태즈메이니아", "호바트", "바로사"], drinks: [
    { name: "바로사 쉬라즈", local: "Barossa Shiraz", abv: "14~15%", what: "후추 향의 진한 호주 레드 와인.", id: "barossa-shiraz" },
    { name: "태즈메이니아 위스키", local: "Tasmanian Whisky", abv: "약 46%", what: "호주 남쪽 섬의 작은 증류소 싱글몰트." }
  ] },
  { code: "554", en: ["new zealand"], cities: ["오클랜드", "웰링턴", "퀸스타운", "크라이스트처치", "말버러"], drinks: [
    { name: "말버러 소비뇽 블랑", local: "Marlborough Sauvignon Blanc", abv: "12.5~13.5%", what: "패션프루트·풀 향이 상큼한 화이트 와인.", id: "nz-sauvignon" },
    { name: "센트럴 오타고 피노 누아", local: "Central Otago Pinot Noir", abv: "약 13.5%", what: "퀸스타운 근처 와이너리의 레드 와인." }
  ] },
  { code: "710", en: ["south africa"], cities: ["케이프타운", "요하네스버그", "스텔렌보스"], drinks: [
    { name: "피노타지", local: "Pinotage", abv: "13.5~14.5%", what: "남아공에서 태어난 포도 품종의 레드 와인.", id: "pinotage" },
    { name: "아마룰라", local: "Amarula", abv: "17%", what: "마룰라 열매로 만든 크림 리큐르.", id: "amarula" }
  ] }
];
