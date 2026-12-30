// โต๊ะทดลองวงจร 3 มิติ: เปลี่ยนที่อยู่ตรงนี้ที่เดียวเมื่อย้ายเว็บ ต่อท้ายด้วย #lab-<ชื่อโค้ด>
const LAB = 'lab/index.html';
// โมเดล 3 มิติที่มีไฟล์แล้ว: models/<id>.glb และภาพย่อ models/<id>.webp ค่าที่ตามมาคือมุมกล้องเริ่มต้น
const MODELS = {
'esp32-devkit':'-28deg 38deg 88%','breadboard':'-25deg 42deg 80%','led':'25deg 78deg 108%','resistor':'20deg 55deg 62%',
'buzzer':'20deg 55deg 105%','push-button':'30deg 55deg 105%','potentiometer':'20deg 58deg 105%','dht22':'25deg 75deg 105%',
'ldr':'25deg 55deg 108%','hc-sr04':'20deg 72deg 105%','oled-ssd1306':'15deg 72deg 105%','lcd1602-i2c':'15deg 70deg 105%',
'servo-sg90':'30deg 65deg 105%','relay-module':'-30deg 50deg 92%','dc-motor':'25deg 55deg 85%','l298n':'-28deg 50deg 100%'
};
