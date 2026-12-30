# Screen-space coordinates of the original paired layout, width in world metres.
views=[
 ('00_All','Toàn cảnh Bắc – Nam',480,540,90,2880,3240),
 ('01_North','Riverside Bắc',480,270,90,2880,1620),
 ('02_South','Riverside Nam',480,810,90,2880,1620),
 ('03_Mill','Cối xay nước và cầu đá',449,224,18.9,1536,960),
 ('04_Bakery','Tiệm bánh và vườn rau',384,303,24.5,1536,960),
 ('05_Falls','Thác ba tầng',165,101,29.6,1536,1080),
 ('06_Root','Cổng cổ thụ',94,136,17.6,1536,1080),
 ('07_Farm','Nông trại phía Tây',128,301,23.8,1536,1040),
 ('08_Pass','Đường mỏ và đèo đá',669,102,24,1536,960),
 ('09_Inn','Quán trọ và lò rèn',827,117,23,1536,960),
 ('10_Weaver','Nhà dệt và chuồng ngựa',819,224,24,1536,960),
 ('11_Pond','Hồ hoa súng và bến gỗ',598,278,18.8,1536,960),
 ('12_Ferry','Thác cửa sông và bến đò',809,403,26.7,1536,960),
 ('13_Camp','Trại ven đồi và bia đá',423,450,26,1536,960),
 ('14_Trail','Lối rừng nối Bắc – Nam',493,550,21,1536,1080),
 ('15_Banyan','Ngã tư cây đa',446,610,23.4,1536,960),
 ('16_Lodge','Nhà khách và hồ sen',120,697,22.4,1536,1440),
 ('17_Wood','Vòng đá và nhà thợ mộc',274,698,21.5,1536,960),
 ('18_Bee','Trại ong và cầu vòm',836,604,23,1536,960),
 ('19_Herb','Cầu gỗ và vườn dược liệu',708,764,23.8,1536,960),
 ('20_Glade','Trại rừng và miếu nhỏ',566,734,22,1536,1216),
 ('21_Fisher','Xóm chài và cầu tàu',309,851,24.6,1536,960),
 ('22_Pavilion','Thủy đình ven biển',129,858,21,1536,960),
 ('23_Beacon','Cửa biển và hải đăng',825,844,25,1536,960),
 ('24_Bay','Thuyền mui và đảo thông',507,964,30,1536,960),
 ('25_Delta','Rừng cửa sông',739,524,20,1536,1080),
 ('26_Coconuts','Rặng dừa và thuyền kéo bờ',570,872,13.6,1536,960),
 ('27_Strand','Bãi triều bên lưới cá',276,871,14,1536,960),
 ('28_Lane','Lối xe qua rừng',487,571,12.8,1536,960),
 ('29_Crossing','Ngã rẽ ven hồ sen',207,764,14,1536,960),
 ('30_Saltwort','Cỏ bò trên cát',293,868,8.5,1440,900),
 ('31_Swash','Nước rút quanh ghềnh đá',262,893,8.8,1440,900),
 ('32_Verge','Lề đất bên hồ sen',206,765,8.7,1440,900),
]
def cameras():
 c=group('35 · Coastal studies')
 rot=B.objects['00_All'].rotation_euler.copy();mat=rot.to_matrix()
 for name,label,x,y,w,nx,ny in views[26:]:
  if name in B.objects:continue
  cam=B.cameras.new(name)
  cam.type='ORTHO';cam.ortho_scale=w;cam.sensor_fit='HORIZONTAL';cam.clip_end=420
  o=obj(name,cam,c);o.rotation_euler=rot
  o.location=V((1,-.8,.7))+mat@V(((x-480)*.09375,(270-y)*.09375,206))
  o['Zone']=label;o['Pixels']=[nx,ny];o.hide_set(True)
