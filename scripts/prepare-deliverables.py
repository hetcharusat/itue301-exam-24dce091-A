"""Rebuild the report, README measurement tables and secret-free Postman files.
Install reportlab first: python -m pip install reportlab
Optional rubric screenshots can be added to evidence/ using names listed below.
"""
import json
import re
from pathlib import Path
from xml.sax.saxutils import escape
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.utils import ImageReader
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, Image, PageBreak, Preformatted
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

ROOT = Path(__file__).resolve().parents[1]
E = ROOT / 'evidence'
bundle = json.loads((E / 'bundle-measurements.json').read_text())
cache = json.loads((E / 'cache-measurements.json').read_text())
before, after = bundle['before'], bundle['after']
bundle_table = '| Build | Main JS (bytes) | Main JS (decimal kB) | Gzip bytes |\n|---|---:|---:|---:|\n' + '\n'.join(
    f"| {title} | {data['bytes']:,} | {data['bytes']/1000:.2f} | {data['gzipBytes']:,} |" for title, data in [('Before: eager AgentPanel',before),('After: lazy AgentPanel',after)])
cache_table = '| Run | MISS (ms) | HIT (ms) |\n|---|---:|---:|\n' + '\n'.join(f"| {r['run']} | {r['missMs']:.2f} | {r['hitMs']:.2f} |" for r in cache['timings']) + f"\n| **Average** | **{cache['averages']['missMs']:.2f}** | **{cache['averages']['hitMs']:.2f}** |"
readme = ROOT / 'README.md'
text = readme.read_text(encoding='utf8')
for name, table in [('BUNDLE',bundle_table),('CACHE',cache_table)]:
    pattern = rf'<!-- {name}_TABLE -->(?:.*?<!-- END_{name}_TABLE -->)?'
    text = re.sub(pattern, f'<!-- {name}_TABLE -->\n{table}\n<!-- END_{name}_TABLE -->', text, flags=re.S)
readme.write_text(text,encoding='utf8')

# Postman exports contain only variable references; filled credentials remain local.
postman=ROOT/'postman';postman.mkdir(exist_ok=True)
def request_item(name, method, path, body=None, role=None, checks=None):
    headers=[]
    if body is not None: headers.append({'key':'Content-Type','value':'application/json'})
    req={'method':method,'header':headers,'url':'{{baseUrl}}'+path}
    if role: req['auth']={'type':'bearer','bearer':[{'key':'token','value':'{{'+role+'Token}}','type':'string'}]}
    if body is not None: req['body']={'mode':'raw','raw':json.dumps(body,indent=2),'options':{'raw':{'language':'json'}}}
    item={'name':name,'request':req}
    if checks: item['event']=[{'listen':'test','script':{'type':'text/javascript','exec':checks}}]
    return item
def status_check(code): return [f"pm.test('HTTP {code}', () => pm.response.to.have.status({code}));"]
login_tests=lambda role: status_check(200)+[f"if(pm.response.code===200) pm.environment.set('{role}Token', pm.response.json().token);"]
items=[
request_item('01 Customer login','POST','/auth/login',{'email':'{{customerEmail}}','password':'{{customerPassword}}'},checks=login_tests('customer')),
request_item('02 Agent login','POST','/auth/login',{'email':'{{agentEmail}}','password':'{{agentPassword}}'},checks=login_tests('agent')),
request_item('03 List hubs and select operational hub','GET','/hubs',checks=status_check(200)+["const h=pm.response.json().hubs.find(x=>x.isOperational); if(h) pm.environment.set('hubId',h._id);","pm.test('X-Cache present',()=>pm.expect(pm.response.headers.get('X-Cache')).to.be.oneOf(['MISS','HIT']));"]),
request_item('04 Book parcel - screenshot 201','POST','/parcels',{'originHubId':'{{hubId}}','destinationCity':'Mumbai','weightKg':2,'serviceType':'express','charge':1},'customer',status_check(201)+["if(pm.response.code===201){const p=pm.response.json().parcel;pm.environment.set('parcelId',p._id);pm.environment.set('trackingId',p.trackingId);pm.test('Server price is 135',()=>pm.expect(p.charge).to.eql(135));}"]),
request_item('05 My parcels','GET','/parcels/my',role='customer',checks=status_check(200)),
request_item('06 Agent advance to in-transit','PATCH','/parcels/{{parcelId}}/status',{'status':'in-transit'},'agent',status_check(200)),
request_item('07 Reject skipped status','PATCH','/parcels/{{parcelId}}/status',{'status':'delivered'},'agent',status_check(400)),
request_item('08 Invalid ObjectId - Task 4 screenshot 400','PATCH','/parcels/not-an-object-id/cancel',role='customer',checks=status_check(400)),
request_item('09 Duplicate email - Task 4 screenshot 409','POST','/auth/register',{'name':'Duplicate customer','email':'{{customerEmail}}','password':'{{customerPassword}}'},checks=status_check(409)),
request_item('10 Hub toggle - invalidate cache','PATCH','/hubs/{{hubId}}',{},'agent',status_check(200)),
request_item('11 Restore hub - invalidate again','PATCH','/hubs/{{hubId}}',{},'agent',status_check(200)),
request_item('12 Cache MISS - capture headers and time','GET','/hubs',checks=status_check(200)+["pm.test('MISS',()=>pm.expect(pm.response.headers.get('X-Cache')).to.eql('MISS'));","console.log('MISS ms:',pm.response.responseTime);"]),
request_item('13 Cache HIT - capture headers and time','GET','/hubs',checks=status_check(200)+["pm.test('HIT',()=>pm.expect(pm.response.headers.get('X-Cache')).to.eql('HIT'));","console.log('HIT ms:',pm.response.responseTime);"]),
request_item('14 Book a separate cancellation parcel','POST','/parcels',{'originHubId':'{{hubId}}','destinationCity':'Pune','weightKg':1,'serviceType':'standard'},'customer',status_check(201)+["if(pm.response.code===201)pm.environment.set('cancelParcelId',pm.response.json().parcel._id);"]),
request_item('15 Cancel own booked parcel','PATCH','/parcels/{{cancelParcelId}}/cancel',role='customer',checks=status_check(200)),
request_item('16 Register new customer - role forced to customer','POST','/auth/register',{'name':'New customer','email':'{{newEmail}}','password':'{{customerPassword}}','role':'agent'},checks=status_check(201)+["pm.test('Customer role enforced',()=>pm.expect(pm.response.json().role).to.eql('customer')); pm.environment.set('newEmail','new-'+Date.now()+'@swiftparcel.test');"]),
]
(postman/'SwiftParcel.postman_collection.json').write_text(json.dumps({'info':{'name':'SwiftParcel - 24DCE091 - Set A','schema':'https://schema.getpostman.com/json/collection/v2.1.0/collection.json','description':'Set local environment passwords first. Run in order. Repeat requests 10-13 three times for cache measurements. Request 16 requires a fresh newEmail.'},'item':items},indent=2))
values={'baseUrl':'http://localhost:4000/api/v1','customerEmail':'customer@swiftparcel.test','customerPassword':'','agentEmail':'agent@swiftparcel.test','agentPassword':'','newEmail':'new-customer@swiftparcel.test','customerToken':'','agentToken':'','hubId':'','parcelId':'','trackingId':'','cancelParcelId':''}
(postman/'SwiftParcel.postman_environment.json').write_text(json.dumps({'name':'SwiftParcel Local (fill passwords locally)','values':[{'key':k,'value':v,'enabled':True,'type':'secret' if 'Password' in k or 'Token' in k else 'default'} for k,v in values.items()],'_postman_variable_scope':'environment'},indent=2))

# PDF report. Code blocks below are source transcripts, never represented as screenshots.
font=Path('C:/Windows/Fonts/arial.ttf');bold=Path('C:/Windows/Fonts/arialbd.ttf')
pdfmetrics.registerFont(TTFont('Report',str(font)))
pdfmetrics.registerFont(TTFont('ReportBold',str(bold)))
styles=getSampleStyleSheet()
styles.add(ParagraphStyle(name='TitleCustom',fontName='ReportBold',fontSize=30,leading=35,textColor=colors.HexColor('#172b44'),spaceAfter=14))
styles.add(ParagraphStyle(name='Sub',fontName='Report',fontSize=11,leading=17,textColor=colors.HexColor('#6c7889'),spaceAfter=15))
styles.add(ParagraphStyle(name='BodyCustom',fontName='Report',fontSize=9,leading=14,textColor=colors.HexColor('#354963'),spaceAfter=10))
styles.add(ParagraphStyle(name='SectionCustom',fontName='ReportBold',fontSize=15,leading=20,textColor=colors.HexColor('#172b44'),spaceBefore=13,spaceAfter=12))
styles.add(ParagraphStyle(name='SmallCustom',fontName='Report',fontSize=7.8,leading=12,textColor=colors.HexColor('#718095'),spaceAfter=8))
styles.add(ParagraphStyle(name='CodeCustom',fontName='Courier',fontSize=7.6,leading=11,textColor=colors.HexColor('#dbe7f6'),backColor=colors.HexColor('#1c304a'),borderPadding=12,spaceBefore=8,spaceAfter=18))
story=[]
def p(s,style='BodyCustom'): return Paragraph(s,styles[style])
def add(s,style='BodyCustom'): story.append(p(s,style))
def heading(s):add(s,'SectionCustom')
def code(s):story.append(Preformatted(s,styles['CodeCustom'],maxLineLength=85))
def table(rows,widths=None):
    rendered=[[p(str(c),'SmallCustom') for c in row] for row in rows]
    t=Table(rendered,colWidths=widths,hAlign='LEFT')
    t.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,0),colors.HexColor('#edf2f8')),('VALIGN',(0,0),(-1,-1),'TOP'),('LINEBELOW',(0,0),(-1,-1),.5,colors.HexColor('#e0e6ee')),('LEFTPADDING',(0,0),(-1,-1),10),('RIGHTPADDING',(0,0),(-1,-1),10),('TOPPADDING',(0,0),(-1,-1),8),('BOTTOMPADDING',(0,0),(-1,-1),6)]))
    story.append(t);story.append(Spacer(1,12))
def page(title,subtitle):
    if story:story.append(PageBreak())
    add('SWIFTPARCEL / ITUE301 / SET A','SmallCustom');add(title,'TitleCustom');add(subtitle,'Sub')
def image(path,maxw=245,maxh=435):
    w,h=ImageReader(str(path)).getSize();scale=min(maxw/w,maxh/h)
    return Image(str(path),width=w*scale,height=h*scale)
def optional(name):
    path=E/name
    if path.exists():story.append(image(path,505,245));story.append(Spacer(1,10));return True
    return False

page('Delivery, thoughtfully built.','Courier Booking & Tracking System | Practical examination report')
table([['STUDENT','ROLL NUMBER','BATCH','DATE'],['Prince Patel','24DCE091','5CE2-A','08 Dec 2026']],[150,110,110,135])
heading('Implementation delivered')
add('SwiftParcel replaces phone bookings and spreadsheet tracking with a secure customer workspace and an agent operations panel. It uses React with Vite, Express.js, and MongoDB with Mongoose. Three exact collection names are used: Customer, Hub and Parcel.')
table([['TASK','IMPLEMENTATION'],['1 - Frontend architecture','Controlled booking form, derived estimate, reusable ParcelCard, context auth and protected client routes.'],['2 - API and lazy loading','Real fetch requests, loading/error handling, client filters, in-place cancellation update and a separate AgentPanel build chunk.'],['3 - REST and middleware','All eight required endpoints plus health and agent list, bcrypt, one-hour JWT, request logger and structured errors.'],['4 - Data and business rules','Validated schemas and indexes, operational hubs, authoritative charges, owner-only cancellation and atomic forward status changes.'],['5 - Performance and events','60-second node-cache, cache invalidation, measured timing pairs, shared custom EventEmitter and two-second asynchronous simulated notifications.']],[115,390])
heading('Verified outcomes')
add(f"Nine of nine MongoDB-backed integration tests passed. A 2 kg express booking returned HTTP 201 with a server-calculated charge of Rs 135. Mean hub response time was {cache['averages']['missMs']:.2f} ms on MISS and {cache['averages']['hitMs']:.2f} ms on HIT.")
add('Evidence status: this report includes real local UI captures and measured API/build/database transcripts. The exact faculty-requested Postman, Slow 3G DevTools and Compass screenshots remain to be added. No public GitHub repository or Google Form submission is claimed.','SmallCustom')

page('A clear delivery workspace.','Real local preview captures | customer and agent experience')
shots=[]
for name in ['dashboard-final.jpg','my-parcels-cards.jpg']:
    path=E/name
    if path.exists(): shots.append(image(path,245,425))
if shots:
    t=Table([shots],colWidths=[252.5]*len(shots));t.setStyle(TableStyle([('VALIGN',(0,0),(-1,-1),'TOP')]));story.append(t)
story.append(Spacer(1,14))
add('The dashboard uses API-provided parcel data. Status colours distinguish booked, in transit, out for delivery, delivered and cancelled states. Express tags are conditional. Cancellation is offered only for booked parcels. The filter works on the fetched array without another API call.')
heading('Browser checks completed')
add('Customer sign-in; loading and populated parcel views; status filtering; live Rs 135 estimate; successful booking and tracking ID; confirmed cancellation; customer redirection away from /agent; agent sign-in and a successful forward parcel status update. The layout was checked at narrow and desktop breakpoints. The preview capture surface is narrow, so the included screenshots show the responsive layout.')

page('The API is the authority.','Recorded HTTP responses and MongoDB persistence')
booking=json.loads((E/'booking-201.json').read_text());parcel=booking['data']['parcel']
heading('Booking succeeded - HTTP 201')
add('Captured by the Node fetch evidence collector against the running Express API and supplied Atlas cluster. The submitted client charge was 1; the server returned the correct charge of 135. This is an actual API transcript, not a Postman screenshot.','SmallCustom')
if not optional('postman-201.jpg'):
    code(json.dumps({'method':'POST','endpoint':'/api/v1/parcels','status':201,'parcel':{k:parcel[k] for k in ['trackingId','destinationCity','weightKg','serviceType','charge','status']}},indent=2))
heading('Task 4 error mapping')
if not optional('postman-error.jpg'):
    code('PATCH /api/v1/parcels/not-an-object-id/cancel -> 400\n'+json.dumps(json.loads((E/'validation-400.json').read_text())['data'],indent=2)+'\n\nPOST /api/v1/auth/register (duplicate email) -> 409\n'+json.dumps(json.loads((E/'duplicate-409.json').read_text())['data'],indent=2))
heading('Read back from MongoDB Atlas')
if not optional('compass.jpg'):
    saved=json.loads((E/'saved-parcel.json').read_text())
    add('Database: '+escape(saved['database'])+' | Collection: Parcel. The saved document was queried after the 201 response. The report snapshot predates a later successful agent status update.','SmallCustom')
    code(json.dumps({k:saved['document'][k] for k in ['_id','trackingId','customerId','originHubId','charge','status']},indent=2))

page('Measured, rather than assumed.','Production bundle comparison, caching and asynchronous work')
heading('Before and after route code splitting')
table([['BUILD','MAIN JS BYTES','GZIP BYTES'],['Eager AgentPanel',f"{before['bytes']:,}",f"{before['gzipBytes']:,}"],['Lazy AgentPanel',f"{after['bytes']:,}",f"{after['gzipBytes']:,}"]],[225,140,140])
add(f"The entry bundle decreased by {before['bytes']-after['bytes']:,} bytes. Only the import strategy changed. The panel is small, so savings are modest; the benefit is deferring its download. Build log files and the Vite manifest are included.",'SmallCustom')
if not optional('build-output.jpg'):
    raw=(E/'build-lazy.txt').read_text(encoding='utf8')
    lines=[line for line in raw.splitlines() if 'dist/' in line]
    code('\n'.join(line.replace('\u2502','|') for line in lines))
heading('Three MISS and HIT pairs')
table([['RUN','MISS (ms)','HIT (ms)']]+[[r['run'],f"{r['missMs']:.2f}",f"{r['hitMs']:.2f}"] for r in cache['timings']]+[['Average',f"{cache['averages']['missMs']:.2f}",f"{cache['averages']['hitMs']:.2f}"]],[225,140,140])
add('Collection method: Node fetch end-to-end wall-clock measurements; local API backed by MongoDB Atlas. Each pair followed agent invalidation. Cache hits avoid the database round trip. These are not Postman timings; repeat in Postman for the exact rubric.','SmallCustom')
optional('postman-cache.jpg')
heading('API completion precedes notification completion')
if not optional('notification-console.jpg'):
    code('[NOTIFY] start 2026-12-08T08:03:48.479Z\n[POST] [/api/v1/parcels] [201] [355.30 ms]\n[NOTIFY] done 2026-12-08T08:03:50.480Z')
add('The listener starts synchronously and yields at its timer await. The 201 response does not wait two seconds. Listener errors are caught. No external message is sent.','SmallCustom')

page('Architecture you can explain.','Validation, authorization, scaling and viva preparation')
table([['LAYER','RESPONSIBILITY'],['React pages','Collect input, derive estimates and filtered views, fetch data and render loading or error states.'],['Reusable ParcelCard','Present props, choose badge colours, conditionally show Express and Cancel, invoke a callback.'],['Auth middleware','Verify the signed Bearer JWT, attach id/role, and authorize permitted roles before controllers.'],['Booking controller','Validate before queries, verify the operational hub, compute charge, create a unique tracking ID, save and emit.'],['MongoDB/Mongoose','Enforce schema validation and unique indexes. Populate origin hub; sort owner parcels by newest first.'],['Shared in-process utilities','Cache hubs for 60 seconds and invalidate on updates; simulate background notification with an EventEmitter listener.']],[135,370])
heading('Richardson Maturity Model')
add('Level 2: resource URLs, HTTP methods and appropriate response codes. The API does not provide hypermedia action links, so it does not claim Level 3.')
heading('Scaling to three instances')
add('Independent node-cache stores diverge: invalidating one instance leaves the others stale until TTL expiry. Replace them with a shared Redis cache and a shared invalidation policy. In-process events are not durable; crashes lose work and another instance cannot retry it. Use a durable queue and separate workers with retries and idempotency, plus an outbox for reliable publication. Keep API instances stateless and share durable MongoDB state and JWT verification configuration.')
heading('Useful viva explanations')
add('Derived state: the estimate is calculated from weight/service during render; storing another state variable risks inconsistency. Middleware order: log every request, parse JSON, route, handle unknown routes, then handle errors. Atomic status updates: include the expected old status in the update filter so two agents cannot both change the same state. bcrypt hashes passwords; JWT signs session claims. Caching trades a bounded freshness window for fewer reads. An asynchronous timer does not make CPU-heavy work parallel.')
heading('Run and reproduce')
code('npm run setup\n# Configure backend/.env and frontend/.env.local\nnpm run seed\nnpm run dev\nnpm test\nnode scripts/measure-bundles.js\nnode scripts/collect-evidence.js')

page('Final submission checklist.','Prepared source and evidence | remaining faculty-specific captures')
add('The implementation is runnable and tested. The following checklist distinguishes completed engineering work from the exact submission artifacts that still require the named tools or user account access.')
table([['ITEM','STATUS'],['React/Express/MongoDB implementation','Complete; the supplied Atlas connection was verified.'],['Integration tests','9 passed, 0 failed. Tests use an isolated, uniquely named database.'],['Production lazy chunk and measurements','Complete. Build transcripts and measurement JSON included.'],['API 201, 400, 409 and persisted parcel','Recorded as actual API/database JSON evidence.'],['MyParcels with cards and filter','Actual responsive UI screenshot included.'],['Postman 201 and 400/409 screenshots','Still required. Import the supplied collection and fill local environment passwords.'],['Postman MISS/HIT screenshots and timings','Still required. Run the toggle/restore/MISS/HIT requests three times.'],['Build console and notification console screenshots','Logs included; exact console screenshots still required.'],['Slow 3G Network screenshot','Still required. Test the production preview, preserve log, open agent route through agent login.'],['Compass/Atlas saved Parcel screenshot','Still required. Use the recorded tracking ID and avoid showing credentials.'],['Public repository and final pushed SHA','Pending authenticated GitHub access. Local source can be committed without secrets.'],['Faculty Google Form submission','Not performed. The Google Form URL has not been supplied.']],[230,275])
heading('Required names')
code('Repository: itue301-exam-24DCE091-5CE2-A\nReport:     24DCE091_SetA_Report.pdf')
add('To regenerate this report after adding captures, install reportlab and run python scripts/prepare-deliverables.py. Optional filenames: postman-201.jpg, postman-error.jpg, postman-cache.jpg, build-output.jpg, notification-console.jpg, compass.jpg. Add the Slow 3G screenshot separately to the final report and update the documented evidence status. Review the README and all code before viva.','SmallCustom')
optional('slow3g.jpg')

def footer(canvas,doc):
    canvas.setStrokeColor(colors.HexColor('#dfe6ee'));canvas.line(45,40,550,40)
    canvas.setFont('Report',7.3);canvas.setFillColor(colors.HexColor('#8a96a6'))
    canvas.drawString(45,27,'SWIFTPARCEL  |  24DCE091  |  5CE2-A')
    canvas.drawRightString(550,27,f'{doc.page}')

target=ROOT/'24DCE091_SetA_Report.pdf'
doc=SimpleDocTemplate(str(target),pagesize=(595.28,841.89),rightMargin=45,leftMargin=45,topMargin=40,bottomMargin=55,title='SwiftParcel - 24DCE091 Set A Report',author='Prince Patel')
doc.build(story,onFirstPage=footer,onLaterPages=footer)
print('Prepared report, measurement tables and secret-free Postman exports.')
