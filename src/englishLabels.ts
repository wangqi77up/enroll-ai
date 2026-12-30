// 英文仅用于双语展示，多段履历复用基础字段翻译。
const labels:Record<string,string> = {
个人信息:'Personal Information',出生信息:'Birth Information',证件信息:'Identity & Visa',联系方式:'Contact Details',指定联系人:'Designated Contact Person Information',
工作经验:'Professional Experience',现任单位:'Current Organization',行业类别:'Industry',经营数据:'Business Figures',上市情况:'Listing Information',工作履历:'Work History',教育经历:'Educational Background',企业简介:'Organization Introduction',申请原因:'Please state your reasons for applying for the Global Chairmen and Presidents Program (GCPP).',发展目标:'What development goals do you aim to achieve through the Global Chairmen and Presidents Program (GCPP)?',成就与荣誉:'Please briefly describe the major achievements and social honors you have attained during your professional career. You may attach supporting materials.',学习情况:'Program Experience',兴趣与意愿:'Interests & Preferences',
中文姓名:'CN Name',英文姓名:'EN Name',性别:'Gender',出生日期:'Date of Birth',国籍:'Nationality',出生地点:'Place of Birth',证件类型:'Type of ID Document',证件号码:'ID Number',是否持有有效美国签证:'Valid U.S. Visa',签证到期时间:'Visa Expiration Date',
手机号码:'Mobile Phone Number',电子邮箱:'Email',通讯地址:'Address',办公电话:'Work Phone Number',衣服尺码:'Clothing Size',LinkedIn账号:'LinkedIn Account',联系人中文姓名:'CN Name',联系人英文姓名:'EN Name',联系人性别:'Gender',与申请人关系:'Relationship',联系人手机号码:'Mobile Phone Number',联系人电子邮箱:'Email',
全职工作年限:'Full-time Work Experience (Years)',管理年限:'Managerial Experience (Years)',现单位任职年限:'Tenure at Current Organization (Years)',现任单位中文名称:'Organization Name (CN)',现任单位英文名称:'Organization Name (EN)',职务:'Position',雇员人数:'Number of Employees',企业性质:'Type of Organization',现任单位网址:'Website',其他行业说明:'Other Industry Details',
上年销售额:'Annual Revenue (RMB 100 Million)',上年利润额:'Annual Profit (RMB 100 Million)',资产管理规模:'Assets Under Management (RMB 100 Million)',公司资产:'Total Assets (RMB 100 Million)',其他年度业务量指标:'Other Annual Business Indicators',是否上市:'Publicly Listed Company',证券交易所:'Listed Stock Exchange',股票代码:'Ticker Symbol',
工作开始时间:'Start Date',工作结束时间:'End Date',工作单位:'Organization',担任职务:'Position / Title',学习开始时间:'Start Date',学习结束时间:'End Date',毕业院校:'Institution',学习专业:'Field of Study',学历或学位:'Degree Obtained',
是否同时申请其他院校课程:'Applying to Other Programs',是否参加过其他商学院培训:'Previous Business School Programs',兴趣爱好:'Personal Interests',是否愿意担任班委:'Class Leadership Interest',是否愿意接待参访:'Willingness to Host Visits'
}
export function englishLabel(name:string){
  return labels[name.replace(/（\d+）$/,'')] || ''
}
