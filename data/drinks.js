// 잔로그 술 도감 데이터
// 술을 추가하려면 아래 목록에 { ... } 한 덩어리를 복사해서 내용만 바꾸면 됩니다.
// id는 영어 소문자와 하이픈으로, 다른 술과 겹치지 않게 지어주세요.
//
// cat(종류): trad 전통주 · soju 소주·백주 · sake 사케·황주 · whisky 위스키 · wine 와인
//            beer 맥주·사이더 · brandy 브랜디 · spirit 진·보드카·럼·아가베 · liqueur 리큐르
// region(지역): kr 한국 · asia 아시아 · europe 유럽 · america 아메리카 · etc 오세아니아·아프리카
// tags(맛): 달콤 새콤 쌉쌀 스모키 과일향 꽃향 곡물향 고소 묵직 깔끔 탄산 향신료
// 도수는 대표적인 제품 기준의 대략적인 값입니다.

// 세계 지도용 나라 코드 (ISO 3166 숫자 코드, 세 자리)
// 술의 country 맨 앞 단어(띄어쓰기 앞)를 지도 위 나라와 연결합니다.
// 새로운 나라의 술을 추가하면 여기에도 한 줄 넣어주세요. 코드는 "ISO 3166 숫자 코드 + 나라 이름"으로 검색하면 나옵니다.
window.COUNTRY_CODES = {
  "한국": ["410"], "일본": ["392"], "중국": ["156"],
  "스코틀랜드": ["826"], "영국": ["826"], "아일랜드": ["372"], "프랑스": ["250"], "독일": ["276"],
  "이탈리아": ["380"], "포르투갈": ["620"], "스페인": ["724"], "폴란드·러시아": ["616", "643"],
  "그리스": ["300"], "체코": ["203"], "벨기에": ["056"],
  "미국": ["840"], "멕시코": ["484"], "카리브해": ["388", "192", "214"], "브라질": ["076"],
  "페루·칠레": ["604", "152"], "아르헨티나": ["032"],
  "뉴질랜드": ["554"], "호주": ["036"], "남아프리카공화국": ["710"]
};

window.DRINKS = [
  // ── 한국 ──
  { id: "makgeolli", name: "막걸리", en: "Makgeolli", country: "한국", region: "kr", cat: "trad", abv: "6%",
    base: "쌀, 누룩", taste: "새콤달콤하고 걸쭉하며 가벼운 탄산이 있다", pair: "파전, 두부김치, 도토리묵", tags: ["새콤", "달콤", "곡물향", "탄산"] },
  { id: "cheongju", name: "청주·약주", en: "Cheongju", country: "한국", region: "kr", cat: "trad", abv: "13~16%",
    base: "쌀, 누룩", taste: "맑고 부드러운 단맛, 은은한 곡물향", pair: "모둠전, 생선회, 갈비찜", tags: ["달콤", "곡물향", "깔끔"] },
  { id: "sogokju", name: "한산소곡주", en: "Hansan Sogokju", country: "한국 충남 서천", region: "kr", cat: "trad", abv: "16~18%",
    base: "찹쌀, 누룩", taste: "꿀처럼 진한 단맛과 묵직한 질감", pair: "육전, 한과, 견과류", tags: ["달콤", "묵직", "곡물향"] },
  { id: "andong-soju", name: "안동소주", en: "Andong Soju", country: "한국 경북 안동", region: "kr", cat: "soju", abv: "40~45%",
    base: "쌀, 누룩 (증류식)", taste: "구수한 누룩향과 묵직한 바디, 긴 여운", pair: "수육, 육회, 헛제삿밥", tags: ["곡물향", "묵직", "고소"] },
  { id: "diluted-soju", name: "희석식 소주", en: "Soju", country: "한국", region: "kr", cat: "soju", abv: "16~17%",
    base: "주정, 물, 감미료", taste: "깔끔하고 살짝 달다. 차갑게 마신다", pair: "삼겹살, 회, 찌개", tags: ["깔끔", "달콤"] },
  { id: "munbaeju", name: "문배주", en: "Munbaeju", country: "한국", region: "kr", cat: "soju", abv: "40%",
    base: "조, 수수, 누룩", taste: "과일을 넣지 않았는데도 문배(돌배) 향이 난다", pair: "담백한 수육, 전", tags: ["과일향", "곡물향", "깔끔"] },
  { id: "igangju", name: "이강주", en: "Igangju", country: "한국 전북 전주", region: "kr", cat: "liqueur", abv: "25%",
    base: "쌀 소주에 배, 생강, 계피, 울금, 꿀", taste: "배의 단맛과 생강·계피의 따뜻한 향", pair: "떡갈비, 약과", tags: ["달콤", "향신료", "과일향"] },
  { id: "bokbunja", name: "복분자주", en: "Bokbunja-ju", country: "한국 전북 고창", region: "kr", cat: "liqueur", abv: "13~15%",
    base: "복분자 (산딸기)", taste: "새콤달콤한 검붉은 베리 맛", pair: "장어구이, 치즈", tags: ["달콤", "새콤", "과일향"] },

  // ── 아시아 ──
  { id: "sake", name: "사케 (준마이 긴조)", en: "Junmai Ginjo Sake", country: "일본", region: "asia", cat: "sake", abv: "15~16%",
    base: "정미한 쌀, 누룩", taste: "사과·멜론 같은 과일향과 깔끔한 감칠맛", pair: "회, 초밥, 두부 요리", tags: ["과일향", "꽃향", "깔끔"] },
  { id: "shochu", name: "고구마 쇼추", en: "Imo Shochu", country: "일본 가고시마", region: "asia", cat: "soju", abv: "25%",
    base: "고구마, 누룩", taste: "군고구마 같은 달큰하고 흙내음 있는 향", pair: "흑돼지, 꼬치구이", tags: ["고소", "달콤", "묵직"] },
  { id: "baijiu", name: "바이주 (장향형)", en: "Baijiu", country: "중국 구이저우", region: "asia", cat: "soju", abv: "53%",
    base: "수수", taste: "간장·발효 향이 강렬하고 여운이 매우 길다", pair: "기름진 중식, 마라 요리", tags: ["묵직", "향신료", "곡물향"] },
  { id: "shaoxing", name: "사오싱주 (소흥주)", en: "Shaoxing Huangjiu", country: "중국 저장", region: "asia", cat: "sake", abv: "14~16%",
    base: "찹쌀, 밀 누룩", taste: "캐러멜·견과 향, 셰리와 비슷한 숙성미", pair: "게 요리, 동파육", tags: ["고소", "달콤", "묵직"] },
  { id: "japanese-whisky", name: "재패니즈 블렌디드 위스키", en: "Japanese Whisky", country: "일본", region: "asia", cat: "whisky", abv: "43%",
    base: "몰트, 그레인", taste: "꿀과 과일, 은은한 오크향으로 섬세하다", pair: "하이볼, 가라아게", tags: ["달콤", "과일향", "깔끔"] },

  // ── 유럽 ──
  { id: "islay-scotch", name: "아일라 싱글몰트", en: "Islay Single Malt", country: "스코틀랜드", region: "europe", cat: "whisky", abv: "43~46%",
    base: "피트로 건조한 보리 맥아", taste: "모닥불·요오드 같은 강한 스모키함과 바다 내음", pair: "훈제 연어, 굴, 다크초콜릿", tags: ["스모키", "묵직", "쌉쌀"] },
  { id: "speyside-scotch", name: "스페이사이드 싱글몰트", en: "Speyside Single Malt", country: "스코틀랜드", region: "europe", cat: "whisky", abv: "40~43%",
    base: "보리 맥아", taste: "사과·배·꿀, 셰리 캐스크라면 말린 과일", pair: "치즈, 견과류", tags: ["과일향", "달콤", "깔끔"] },
  { id: "irish-whiskey", name: "아이리시 위스키", en: "Irish Whiskey", country: "아일랜드", region: "europe", cat: "whisky", abv: "40%",
    base: "보리 (몰트·언몰티드), 그레인", taste: "세 번 증류해 부드럽고 바닐라 향", pair: "아이리시 스튜, 감자요리", tags: ["달콤", "깔끔"] },
  { id: "bordeaux", name: "보르도 레드", en: "Bordeaux Rouge", country: "프랑스", region: "europe", cat: "wine", abv: "13~14%",
    base: "카베르네 소비뇽, 메를로", taste: "검은 과실, 단단한 타닌과 삼나무 향", pair: "스테이크, 양갈비", tags: ["묵직", "과일향", "쌉쌀"] },
  { id: "burgundy-pinot", name: "부르고뉴 피노 누아", en: "Bourgogne Pinot Noir", country: "프랑스", region: "europe", cat: "wine", abv: "12.5~13.5%",
    base: "피노 누아", taste: "체리·라즈베리, 버섯과 흙내음, 가벼운 바디", pair: "오리, 버섯 요리, 연어", tags: ["과일향", "새콤", "깔끔"] },
  { id: "champagne", name: "샴페인", en: "Champagne", country: "프랑스", region: "europe", cat: "wine", abv: "12%",
    base: "샤르도네, 피노 누아, 피노 뫼니에", taste: "섬세한 기포, 사과와 갓 구운 빵 향", pair: "굴, 튀김, 치킨", tags: ["탄산", "새콤", "깔끔"] },
  { id: "riesling", name: "모젤 리슬링", en: "Mosel Riesling", country: "독일", region: "europe", cat: "wine", abv: "8~12%",
    base: "리슬링", taste: "청사과·복숭아, 높은 산미와 은은한 단맛", pair: "매운 음식, 아시아 요리", tags: ["새콤", "달콤", "과일향"] },
  { id: "chianti", name: "키안티 클라시코", en: "Chianti Classico", country: "이탈리아", region: "europe", cat: "wine", abv: "13~14%",
    base: "산지오베제", taste: "체리, 허브, 산뜻한 산미", pair: "토마토 파스타, 피자", tags: ["새콤", "과일향", "쌉쌀"] },
  { id: "port", name: "포트 와인", en: "Port", country: "포르투갈", region: "europe", cat: "wine", abv: "19~20%",
    base: "포르투갈 토착 포도 (주정강화)", taste: "진한 단맛과 건포도·초콜릿 향", pair: "블루치즈, 디저트", tags: ["달콤", "묵직", "과일향"] },
  { id: "sherry", name: "피노 셰리", en: "Fino Sherry", country: "스페인", region: "europe", cat: "wine", abv: "15%",
    base: "팔로미노 (주정강화)", taste: "드라이하고 짭조름한 견과 향", pair: "올리브, 하몽, 타파스", tags: ["고소", "깔끔", "쌉쌀"] },
  { id: "cognac", name: "코냑", en: "Cognac", country: "프랑스", region: "europe", cat: "brandy", abv: "40%",
    base: "위니 블랑 포도 (증류 후 오크 숙성)", taste: "바닐라, 말린 과일, 부드러운 오크", pair: "다크초콜릿, 시가", tags: ["달콤", "과일향", "묵직"] },
  { id: "calvados", name: "칼바도스", en: "Calvados", country: "프랑스 노르망디", region: "europe", cat: "brandy", abv: "40%",
    base: "사과 (사과 브랜디)", taste: "구운 사과와 시나몬 향", pair: "카망베르, 애플파이", tags: ["과일향", "향신료", "달콤"] },
  { id: "grappa", name: "그라파", en: "Grappa", country: "이탈리아", region: "europe", cat: "brandy", abv: "40%",
    base: "와인 만들고 남은 포도 껍질과 씨", taste: "강렬하고 투명, 포도와 허브 향", pair: "에스프레소, 식후주", tags: ["깔끔", "꽃향"] },
  { id: "london-gin", name: "런던 드라이 진", en: "London Dry Gin", country: "영국", region: "europe", cat: "spirit", abv: "40~47%",
    base: "곡물 주정, 주니퍼 베리와 허브", taste: "솔향·시트러스, 드라이하고 상쾌", pair: "진토닉, 피시 앤 칩스", tags: ["깔끔", "향신료", "쌉쌀"] },
  { id: "vodka", name: "보드카", en: "Vodka", country: "폴란드·러시아", region: "europe", cat: "spirit", abv: "40%",
    base: "밀, 호밀, 감자 등", taste: "향이 거의 없고 깨끗하다", pair: "피클, 청어, 캐비어", tags: ["깔끔"] },
  { id: "ouzo", name: "우조", en: "Ouzo", country: "그리스", region: "europe", cat: "spirit", abv: "40%",
    base: "포도 주정, 아니스", taste: "감초 같은 아니스 향. 물을 타면 하얗게 변한다", pair: "문어 구이, 메제", tags: ["향신료", "달콤"] },
  { id: "weissbier", name: "바이스비어", en: "Weissbier", country: "독일 바이에른", region: "europe", cat: "beer", abv: "5~5.5%",
    base: "밀 맥아, 보리 맥아", taste: "바나나·정향 향, 부드러운 거품", pair: "흰 소시지, 프레첼", tags: ["과일향", "향신료", "탄산"] },
  { id: "pilsner", name: "체코 필스너", en: "Czech Pilsner", country: "체코", region: "europe", cat: "beer", abv: "4.4%",
    base: "보리 맥아, 자츠 홉", taste: "고소한 몰트와 깔끔한 홉의 쌉쌀함", pair: "슈니첼, 감자튀김", tags: ["쌉쌀", "깔끔", "탄산"] },
  { id: "stout", name: "아이리시 스타우트", en: "Irish Stout", country: "아일랜드", region: "europe", cat: "beer", abv: "4.2%",
    base: "볶은 보리", taste: "커피·초콜릿 향, 크리미한 거품", pair: "굴, 스테이크 파이", tags: ["고소", "쌉쌀", "묵직"] },
  { id: "trappist", name: "트라피스트 맥주", en: "Trappist Ale", country: "벨기에", region: "europe", cat: "beer", abv: "6~10%",
    base: "보리 맥아, 캔디 슈거", taste: "건포도·캐러멜, 효모의 과일향", pair: "숙성 치즈, 홍합", tags: ["달콤", "과일향", "묵직"] },
  { id: "cidre", name: "시드르", en: "Cidre", country: "프랑스 브르타뉴", region: "europe", cat: "beer", abv: "4~5%",
    base: "사과", taste: "새콤한 사과, 가벼운 탄산", pair: "갈레트, 크레페", tags: ["새콤", "과일향", "탄산"] },

  // ── 아메리카 ──
  { id: "bourbon", name: "버번", en: "Bourbon", country: "미국 켄터키", region: "america", cat: "whisky", abv: "40~50%",
    base: "옥수수 51% 이상 (새 오크통 숙성)", taste: "바닐라·캐러멜, 달콤하고 진하다", pair: "바비큐, 피칸파이", tags: ["달콤", "묵직", "향신료"] },
  { id: "tequila", name: "데킬라 블랑코", en: "Tequila Blanco", country: "멕시코 할리스코", region: "america", cat: "spirit", abv: "38~40%",
    base: "블루 아가베", taste: "익힌 아가베의 단맛, 후추와 풀향", pair: "타코, 라임과 소금", tags: ["향신료", "깔끔"] },
  { id: "mezcal", name: "메스칼", en: "Mezcal", country: "멕시코 오악사카", region: "america", cat: "spirit", abv: "40~48%",
    base: "아가베 (땅속 화덕에서 구움)", taste: "훈연 향과 흙내음", pair: "오렌지와 칠리 소금", tags: ["스모키", "묵직", "향신료"] },
  { id: "rum", name: "다크 럼", en: "Dark Rum", country: "카리브해", region: "america", cat: "spirit", abv: "40%",
    base: "당밀 (사탕수수)", taste: "흑설탕·바나나·향신료", pair: "디저트, 다크초콜릿", tags: ["달콤", "향신료", "묵직"] },
  { id: "cachaca", name: "카샤사", en: "Cachaça", country: "브라질", region: "america", cat: "spirit", abv: "38~48%",
    base: "사탕수수 즙", taste: "풀향과 사탕수수의 단맛", pair: "카이피리냐, 슈하스코", tags: ["달콤", "깔끔"] },
  { id: "pisco", name: "피스코", en: "Pisco", country: "페루·칠레", region: "america", cat: "brandy", abv: "40%",
    base: "포도 (숙성 없는 브랜디)", taste: "꽃과 포도 향, 깨끗한 맛", pair: "피스코 사워, 세비체", tags: ["꽃향", "과일향", "깔끔"] },
  { id: "malbec", name: "말벡", en: "Malbec", country: "아르헨티나 멘도사", region: "america", cat: "wine", abv: "13.5~14.5%",
    base: "말벡", taste: "자두·블랙베리, 부드러운 타닌", pair: "아사도(숯불 소고기)", tags: ["과일향", "묵직"] },
  { id: "napa-cab", name: "나파 카베르네 소비뇽", en: "Napa Cabernet Sauvignon", country: "미국 캘리포니아", region: "america", cat: "wine", abv: "14~15%",
    base: "카베르네 소비뇽", taste: "블랙커런트, 진한 바디와 오크", pair: "립아이 스테이크", tags: ["묵직", "과일향", "쌉쌀"] },
  { id: "ipa", name: "아메리칸 IPA", en: "American IPA", country: "미국", region: "america", cat: "beer", abv: "6~7%",
    base: "보리 맥아, 미국산 홉", taste: "자몽·솔향, 강한 쌉쌀함", pair: "버거, 매운 치킨", tags: ["쌉쌀", "과일향", "탄산"] },

  // ── 오세아니아·아프리카 ──
  { id: "nz-sauvignon", name: "말버러 소비뇽 블랑", en: "Marlborough Sauvignon Blanc", country: "뉴질랜드", region: "etc", cat: "wine", abv: "12.5~13%",
    base: "소비뇽 블랑", taste: "패션프루트·풀향, 상큼한 산미", pair: "샐러드, 염소치즈, 해산물", tags: ["새콤", "과일향", "깔끔"] },
  { id: "barossa-shiraz", name: "바로사 쉬라즈", en: "Barossa Shiraz", country: "호주", region: "etc", cat: "wine", abv: "14.5%",
    base: "쉬라즈", taste: "잘 익은 검은 과실과 후추 향", pair: "바비큐, 양고기", tags: ["묵직", "과일향", "향신료"] },
  { id: "pinotage", name: "피노타지", en: "Pinotage", country: "남아프리카공화국", region: "etc", cat: "wine", abv: "13.5~14%",
    base: "피노타지 (피노 누아 × 생소)", taste: "자두, 훈연과 커피 향", pair: "브라이(바비큐)", tags: ["과일향", "스모키", "묵직"] },
  { id: "amarula", name: "아마룰라", en: "Amarula", country: "남아프리카공화국", region: "etc", cat: "liqueur", abv: "17%",
    base: "마룰라 열매, 크림", taste: "캐러멜과 열대과일이 섞인 크리미한 단맛", pair: "아이스크림, 커피", tags: ["달콤", "고소", "과일향"] }
];
