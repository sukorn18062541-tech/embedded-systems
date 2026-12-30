/* โค้ดตัวอย่างชุดเดียวกับเว็บบทเรียน เปลี่ยนเฉพาะชื่อและรหัส Wi-Fi ให้ตรงกับเราเตอร์บนโต๊ะ */
const SKETCH = {
blink: String.raw`// สัปดาห์ 2: ไฟกะพริบ และอ่านข้อมูลชิป
const int LED_PIN = 2;          // LED บนบอร์ด (บางรุ่นไม่มี ให้ต่อ LED ภายนอก)

void setup() {
  Serial.begin(115200);
  pinMode(LED_PIN, OUTPUT);
  delay(500);
  Serial.printf("ชิป: %s\n", ESP.getChipModel());
  Serial.printf("ความเร็ว: %lu MHz\n", (unsigned long)getCpuFrequencyMhz());
  Serial.printf("แฟลช: %lu MB\n", (unsigned long)(ESP.getFlashChipSize() / 1024 / 1024));
}

void loop() {
  digitalWrite(LED_PIN, HIGH);
  delay(500);                   // ติด 0.5 วินาที
  digitalWrite(LED_PIN, LOW);
  delay(500);                   // ดับ 0.5 วินาที
}
`,
cbasic: String.raw`// สัปดาห์ 3: ตัวแปร อาร์เรย์ ลูป เงื่อนไข และฟังก์ชัน
const int N = 5;
float temps[N] = {27.5, 29.0, 31.2, 35.8, 38.4};

// คืนค่าเฉลี่ยของข้อมูลในอาร์เรย์
float average(const float data[], int count) {
  float sum = 0;
  for (int i = 0; i < count; i++) {
    sum += data[i];
  }
  return sum / count;
}

// แปลงอุณหภูมิเป็นข้อความระดับ
const char* levelOf(float t) {
  if (t >= 38.0) return "อันตราย";
  if (t >= 35.0) return "ร้อน";
  return "ปกติ";
}

void setup() {
  Serial.begin(115200);
  delay(500);
  for (int i = 0; i < N; i++) {
    Serial.printf("ครั้งที่ %d: %.1f C -> %s\n", i + 1, temps[i], levelOf(temps[i]));
  }
  Serial.printf("ค่าเฉลี่ย: %.2f C\n", average(temps, N));
}

void loop() {
}
`,
traffic: String.raw`// สัปดาห์ 4: ไฟจราจรจำลอง พร้อมเสียงเตือน
const int LEDS[3]  = {25, 26, 27};          // แดง เหลือง เขียว
const int ORDER[3] = {0, 2, 1};             // ลำดับ: แดง -> เขียว -> เหลือง
const int HOLD[3]  = {4000, 4000, 1500};    // เวลาของแต่ละช่วง (ms)
const int BUZZER   = 13;                    // บัซเซอร์แบบพาสซีฟ

void showOnly(int index) {
  for (int i = 0; i < 3; i++) {
    digitalWrite(LEDS[i], i == index ? HIGH : LOW);
  }
}

void setup() {
  for (int i = 0; i < 3; i++) {
    pinMode(LEDS[i], OUTPUT);
  }
  pinMode(BUZZER, OUTPUT);
}

void loop() {
  for (int step = 0; step < 3; step++) {
    showOnly(ORDER[step]);
    tone(BUZZER, 1500, 100);                // ดังสั้นๆ ทุกครั้งที่เปลี่ยนไฟ
    delay(HOLD[step]);
  }
}
`,
button: String.raw`// สัปดาห์ 5: กดหนึ่งครั้งเปิด กดอีกครั้งปิด (มีดีเบาซ์)
const int BTN_PIN = 32;
const int LED_PIN = 25;
const unsigned long DEBOUNCE_MS = 30;

bool ledOn = false;
int stableState = HIGH;           // INPUT_PULLUP: ไม่กด = HIGH
int lastReading = HIGH;
unsigned long lastChange = 0;

void setup() {
  Serial.begin(115200);
  pinMode(BTN_PIN, INPUT_PULLUP);
  pinMode(LED_PIN, OUTPUT);
}

void loop() {
  int reading = digitalRead(BTN_PIN);

  if (reading != lastReading) {   // สัญญาณเพิ่งเปลี่ยน เริ่มจับเวลาใหม่
    lastChange = millis();
    lastReading = reading;
  }

  // นิ่งนานพอ และต่างจากสถานะเดิม จึงถือว่าเปลี่ยนจริง
  if (millis() - lastChange > DEBOUNCE_MS && reading != stableState) {
    stableState = reading;
    if (stableState == LOW) {     // LOW = กำลังกด
      ledOn = !ledOn;
      digitalWrite(LED_PIN, ledOn);
      Serial.println(ledOn ? "เปิดไฟ" : "ปิดไฟ");
    }
  }
}
`,
dimmer: String.raw`// สัปดาห์ 6: หมุนโวลุ่มเพื่อหรี่ไฟ
const int POT_PIN  = 34;          // ADC1 ใช้พร้อม Wi-Fi ได้
const int LED_PIN  = 25;
const int PWM_FREQ = 5000;        // Hz
const int PWM_BITS = 8;           // ดิวตี้ 0-255

void setup() {
  Serial.begin(115200);
  ledcAttach(LED_PIN, PWM_FREQ, PWM_BITS);
}

void loop() {
  int raw  = analogRead(POT_PIN);                 // 0-4095
  int mv   = analogReadMilliVolts(POT_PIN);       // ค่าที่ปรับเทียบแล้ว (mV)
  int duty = map(raw, 0, 4095, 0, 255);

  ledcWrite(LED_PIN, duty);
  Serial.printf("raw=%d  mV=%d  duty=%d\n", raw, mv, duty);
  delay(100);
}
`,
sensors: String.raw`// สัปดาห์ 7: อ่านอุณหภูมิ แสง และระยะทาง
// ไลบรารี: DHT sensor library (Adafruit)
#include <DHT.h>

const int DHT_PIN  = 4;
const int LDR_PIN  = 35;
const int TRIG_PIN = 18;
const int ECHO_PIN = 19;          // ต้องผ่านวงจรแบ่งแรงดัน

DHT dht(DHT_PIN, DHT22);          // ถ้าใช้ DHT11 ให้เปลี่ยนเป็น DHT11

// คืนระยะเป็นเซนติเมตร หรือ -1 ถ้าไม่มีเสียงสะท้อน
float readDistanceCm() {
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);
  unsigned long us = pulseIn(ECHO_PIN, HIGH, 30000);
  if (us == 0) return -1;
  return us * 0.0343 / 2;
}

void setup() {
  Serial.begin(115200);
  dht.begin();
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
}

void loop() {
  float t = dht.readTemperature();
  float h = dht.readHumidity();
  int light = analogRead(LDR_PIN);
  float cm = readDistanceCm();

  if (isnan(t) || isnan(h)) {
    Serial.println("อ่าน DHT ไม่ได้ ตรวจสายสัญญาณ");
  } else {
    Serial.printf("อุณหภูมิ %.1f C  ความชื้น %.0f %%\n", t, h);
  }
  Serial.printf("แสง %d  ระยะ %.1f cm\n", light, cm);
  delay(2000);                    // DHT22 อ่านได้ไม่ถี่กว่า 2 วินาที
}
`,
oled: String.raw`// สัปดาห์ 9: แสดงค่าแรงดันบนจอ OLED 128x64
// ไลบรารี: Adafruit SSD1306 และ Adafruit GFX
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

const int POT_PIN = 34;
Adafruit_SSD1306 display(128, 64, &Wire, -1);

void setup() {
  Serial.begin(115200);
  Wire.begin(21, 22);                       // SDA, SCL
  if (!display.begin(SSD1306_SWITCHCAPVCC, 0x3C)) {
    Serial.println("ไม่พบจอ OLED ตรวจสายและแอดเดรส");
    while (true) delay(1000);
  }
  display.setTextColor(SSD1306_WHITE);
}

void loop() {
  int mv = analogReadMilliVolts(POT_PIN);
  int bar = constrain(map(mv, 0, 3300, 0, 124), 0, 124);

  display.clearDisplay();
  display.setTextSize(1);
  display.setCursor(0, 0);
  display.print("Voltage");
  display.setTextSize(2);
  display.setCursor(0, 16);
  display.printf("%.2f V", mv / 1000.0);
  display.drawRect(0, 46, 128, 14, SSD1306_WHITE);
  display.fillRect(2, 48, bar, 10, SSD1306_WHITE);
  display.display();                        // ส่งภาพทั้งหมดไปที่จอ
  delay(200);
}
`,
lcd: String.raw`// สัปดาห์ 9 (ทางเลือก): จอ LCD 16x2 แบบ I2C
// ไลบรารี: LiquidCrystal_I2C
#include <Wire.h>
#include <LiquidCrystal_I2C.h>

LiquidCrystal_I2C lcd(0x27, 16, 2);         // บางโมดูลใช้ 0x3F

void setup() {
  Wire.begin(21, 22);
  lcd.init();
  lcd.backlight();
  lcd.setCursor(0, 0);
  lcd.print("Embedded System");
}

void loop() {
  lcd.setCursor(0, 1);
  lcd.print("Time: ");
  lcd.print(millis() / 1000);
  lcd.print(" s   ");                       // ช่องว่างลบตัวเลขเก่าที่ค้าง
  delay(500);
}
`,
servo: String.raw`// สัปดาห์ 10: เซอร์โวหมุนตามโวลุ่ม และรีเลย์ทำงานเมื่อเกิน 90 องศา
const int POT_PIN   = 34;
const int SERVO_PIN = 14;
const int RELAY_PIN = 23;
const int RELAY_ON  = LOW;                  // โมดูลส่วนใหญ่ทำงานที่ LOW
const int RELAY_OFF = HIGH;

// เซอร์โวรับพัลส์ทุก 20 ms: กว้าง 500-2400 us = 0-180 องศา
void servoWrite(int angle) {
  angle = constrain(angle, 0, 180);
  uint32_t us = map(angle, 0, 180, 500, 2400);
  ledcWrite(SERVO_PIN, us * 65536 / 20000); // PWM 16 บิต คาบ 20,000 us
}

void setup() {
  digitalWrite(RELAY_PIN, RELAY_OFF);       // กำหนดให้ปิดก่อนตั้งเป็นเอาต์พุต
  pinMode(RELAY_PIN, OUTPUT);
  digitalWrite(RELAY_PIN, RELAY_OFF);
  ledcAttach(SERVO_PIN, 50, 16);            // 50 Hz, 16 บิต
}

void loop() {
  int angle = map(analogRead(POT_PIN), 0, 4095, 0, 180);
  servoWrite(angle);
  digitalWrite(RELAY_PIN, angle > 90 ? RELAY_ON : RELAY_OFF);
  delay(20);
}
`,
motor: String.raw`// สัปดาห์ 10: ปรับความเร็วและทิศทางมอเตอร์ DC ผ่านไดรเวอร์ L298N
const int IN1 = 16;
const int IN2 = 17;
const int ENA = 19;                         // ถอดจัมเปอร์ ENA บนโมดูลออกก่อน

// speed: -255 (ถอยหลังเต็มที่) ถึง 255 (เดินหน้าเต็มที่)
void motor(int speed) {
  speed = constrain(speed, -255, 255);
  digitalWrite(IN1, speed > 0 ? HIGH : LOW);
  digitalWrite(IN2, speed < 0 ? HIGH : LOW);
  ledcWrite(ENA, abs(speed));
}

void setup() {
  pinMode(IN1, OUTPUT);
  pinMode(IN2, OUTPUT);
  ledcAttach(ENA, 1000, 8);
}

void loop() {
  motor(150);
  delay(2000);
  motor(0);                                 // หยุดก่อนกลับทิศ ลดกระแสกระชาก
  delay(500);
  motor(-150);
  delay(2000);
  motor(0);
  delay(500);
}
`,
i2cscan: String.raw`// สัปดาห์ 11: ค้นหาอุปกรณ์บนบัส I2C
#include <Wire.h>

void setup() {
  Serial.begin(115200);
  Wire.begin(21, 22);
}

void loop() {
  int found = 0;
  for (uint8_t addr = 1; addr < 127; addr++) {
    Wire.beginTransmission(addr);
    if (Wire.endTransmission() == 0) {      // 0 = มีอุปกรณ์ตอบรับ (ACK)
      Serial.printf("พบอุปกรณ์ที่ 0x%02X\n", addr);
      found++;
    }
  }
  Serial.printf("รวม %d ตัว\n\n", found);
  delay(3000);
}
`,
uart: String.raw`// สัปดาห์ 11: ส่งและรับข้อมูลผ่าน UART2
// บอร์ดเดียว: ต่อสาย GPIO17 (TX) เข้ากับ GPIO16 (RX)
// สองบอร์ด: ไขว้ TX-RX และต่อ GND ร่วมกัน
const int RX_PIN = 16;
const int TX_PIN = 17;
int counter = 0;

void setup() {
  Serial.begin(115200);
  Serial2.begin(9600, SERIAL_8N1, RX_PIN, TX_PIN);
  Serial2.setTimeout(200);
}

void loop() {
  // รูปแบบข้อความ: T,ลำดับ,ค่า แล้วขึ้นบรรทัดใหม่
  Serial2.printf("T,%d,%.1f\n", counter, 25.0 + counter % 10);
  counter++;

  String line = Serial2.readStringUntil('\n');
  int id;
  float value;
  if (sscanf(line.c_str(), "T,%d,%f", &id, &value) == 2) {
    Serial.printf("รับลำดับ %d ค่า %.1f\n", id, value);
  } else {
    Serial.println("ไม่มีข้อมูล หรือรูปแบบผิด");
  }
  delay(1000);
}
`,
spi: String.raw`// สัปดาห์ 11: ทดสอบ SPI ด้วยการวนสายกลับ
// ต่อสาย GPIO23 (MOSI) เข้ากับ GPIO19 (MISO)
#include <SPI.h>

const int CS_PIN = 5;

void setup() {
  Serial.begin(115200);
  pinMode(CS_PIN, OUTPUT);
  digitalWrite(CS_PIN, HIGH);
  SPI.begin(18, 19, 23, CS_PIN);            // SCK, MISO, MOSI, CS
}

void loop() {
  uint8_t sent = random(256);
  SPI.beginTransaction(SPISettings(1000000, MSBFIRST, SPI_MODE0));
  digitalWrite(CS_PIN, LOW);
  uint8_t got = SPI.transfer(sent);         // ส่งและรับพร้อมกัน
  digitalWrite(CS_PIN, HIGH);
  SPI.endTransaction();

  Serial.printf("ส่ง 0x%02X รับ 0x%02X %s\n", sent, got, sent == got ? "ตรงกัน" : "ไม่ตรง");
  delay(1000);
}
`,
multitask: String.raw`// สัปดาห์ 12: ทำสามงานพร้อมกันโดยไม่ใช้ delay()
const int LED_A = 25;
const int LED_B = 26;

unsigned long lastA = 0, lastB = 0, lastPrint = 0;
bool stateA = false, stateB = false;

void setup() {
  Serial.begin(115200);
  pinMode(LED_A, OUTPUT);
  pinMode(LED_B, OUTPUT);
}

void loop() {
  unsigned long now = millis();

  if (now - lastA >= 200) {                 // งานที่ 1: ทุก 200 ms
    lastA = now;
    stateA = !stateA;
    digitalWrite(LED_A, stateA);
  }
  if (now - lastB >= 700) {                 // งานที่ 2: ทุก 700 ms
    lastB = now;
    stateB = !stateB;
    digitalWrite(LED_B, stateB);
  }
  if (now - lastPrint >= 1000) {            // งานที่ 3: ทุก 1 วินาที
    lastPrint = now;
    Serial.printf("ทำงานมาแล้ว %lu วินาที\n", now / 1000);
  }
}
`,
interrupt: String.raw`// สัปดาห์ 12: นับจำนวนกดด้วยอินเทอร์รัปต์ และจับเวลาด้วยฮาร์ดแวร์ไทเมอร์
const int BTN_PIN = 32;
const int LED_PIN = 25;

hw_timer_t *timer = NULL;
portMUX_TYPE mux = portMUX_INITIALIZER_UNLOCKED;
volatile int pressCount = 0;
volatile bool secondFlag = false;
volatile unsigned long lastPressMs = 0;

void IRAM_ATTR onPress() {
  unsigned long now = millis();
  if (now - lastPressMs > 200) {            // ตัดการเด้งของสวิตช์
    lastPressMs = now;
    portENTER_CRITICAL_ISR(&mux);
    pressCount = pressCount + 1;
    portEXIT_CRITICAL_ISR(&mux);
  }
}

void IRAM_ATTR onSecond() {
  secondFlag = true;                        // ตั้งธงแล้วออก ไปทำงานจริงใน loop()
}

void setup() {
  Serial.begin(115200);
  pinMode(LED_PIN, OUTPUT);
  pinMode(BTN_PIN, INPUT_PULLUP);
  attachInterrupt(digitalPinToInterrupt(BTN_PIN), onPress, FALLING);

  timer = timerBegin(1000000);              // นับ 1,000,000 ครั้งต่อวินาที
  timerAttachInterrupt(timer, &onSecond);
  timerAlarm(timer, 1000000, true, 0);      // ครบทุก 1 วินาที วนซ้ำตลอด
}

void loop() {
  if (secondFlag) {
    secondFlag = false;
    portENTER_CRITICAL(&mux);
    int count = pressCount;
    pressCount = 0;
    portEXIT_CRITICAL(&mux);

    digitalWrite(LED_PIN, !digitalRead(LED_PIN));
    Serial.printf("วินาทีที่ผ่านมากด %d ครั้ง\n", count);
  }
}
`,
webdash: String.raw`// สัปดาห์ 13: แดชบอร์ดบน ESP32 เปิดดูจากมือถือในวง Wi-Fi เดียวกัน
#include <WiFi.h>
#include <WebServer.h>
#include <DHT.h>

const char* WIFI_SSID = "LAB-WIFI";
const char* WIFI_PASS = "12345678";
const int LED_PIN = 25;

DHT dht(4, DHT22);
WebServer server(80);
float temp = NAN, humi = NAN;
unsigned long lastRead = 0;

const char PAGE[] = R"HTML(<!DOCTYPE html><html lang="th"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>ESP32</title></head>
<body style="font-family:sans-serif;text-align:center">
<h1>ห้องปฏิบัติการ</h1>
<h2><span id="t">-</span> &deg;C &nbsp; <span id="h">-</span> %</h2>
<button onclick="fetch('/led',{method:'POST'})">เปิด/ปิดไฟ</button>
<script>
setInterval(async () => {
  const d = await (await fetch('/data')).json();
  document.getElementById('t').textContent = d.t ?? '-';
  document.getElementById('h').textContent = d.h ?? '-';
}, 2000);
</script></body></html>)HTML";

void handleData() {
  char json[64];
  if (isnan(temp) || isnan(humi)) {
    snprintf(json, sizeof(json), "{\"t\":null,\"h\":null}");
  } else {
    snprintf(json, sizeof(json), "{\"t\":%.1f,\"h\":%.1f}", temp, humi);
  }
  server.send(200, "application/json", json);
}

void handleLed() {
  digitalWrite(LED_PIN, !digitalRead(LED_PIN));
  server.send(200, "text/plain", "OK");
}

void setup() {
  Serial.begin(115200);
  pinMode(LED_PIN, OUTPUT);
  dht.begin();

  WiFi.begin(WIFI_SSID, WIFI_PASS);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.print("\nเปิดเว็บที่ http://");
  Serial.println(WiFi.localIP());

  server.on("/", []() { server.send(200, "text/html", PAGE); });
  server.on("/data", handleData);
  server.on("/led", HTTP_POST, handleLed);
  server.begin();
}

void loop() {
  server.handleClient();
  if (millis() - lastRead >= 2000) {
    lastRead = millis();
    temp = dht.readTemperature();
    humi = dht.readHumidity();
  }
}
`,
mqtt: String.raw`// สัปดาห์ 13: ส่งค่าขึ้นอินเทอร์เน็ตด้วย MQTT
// ไลบรารี: PubSubClient
#include <WiFi.h>
#include <PubSubClient.h>

const char* WIFI_SSID = "LAB-WIFI";
const char* WIFI_PASS = "12345678";
const char* BROKER    = "broker.hivemq.com";       // โบรกเกอร์สาธารณะ ใช้ทดลองเท่านั้น
const char* TOPIC_OUT = "embedded/group01/light";  // เปลี่ยน group01 เป็นกลุ่มของตน
const char* TOPIC_IN  = "embedded/group01/led";
const int LDR_PIN = 35;
const int LED_PIN = 25;

WiFiClient net;
PubSubClient mqtt(net);
unsigned long lastSend = 0;

void onMessage(char* topic, byte* payload, unsigned int length) {
  if (length > 0) {
    digitalWrite(LED_PIN, payload[0] == '1' ? HIGH : LOW);
  }
}

void connectMqtt() {
  while (!mqtt.connected()) {
    String id = "esp32-" + String((uint32_t)ESP.getEfuseMac(), HEX);
    if (mqtt.connect(id.c_str())) {
      mqtt.subscribe(TOPIC_IN);
      Serial.println("ต่อ MQTT แล้ว");
    } else {
      Serial.printf("ต่อไม่ได้ รหัส %d ลองใหม่ใน 3 วินาที\n", mqtt.state());
      delay(3000);
    }
  }
}

void setup() {
  Serial.begin(115200);
  pinMode(LED_PIN, OUTPUT);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
  }
  mqtt.setServer(BROKER, 1883);
  mqtt.setCallback(onMessage);
}

void loop() {
  if (!mqtt.connected()) connectMqtt();
  mqtt.loop();

  if (millis() - lastSend >= 5000) {
    lastSend = millis();
    char text[12];
    snprintf(text, sizeof(text), "%d", analogRead(LDR_PIN));
    mqtt.publish(TOPIC_OUT, text);
    Serial.println(text);
  }
}
`,
project: String.raw`// สัปดาห์ 14: โครงโปรแกรมสำหรับโครงงาน (อ่านค่า -> ตัดสินใจ -> สั่งงาน)
const int SENSOR_PIN = 35;
const int OUTPUT_PIN = 25;
const int LIMIT_ON  = 1500;                 // ต่ำกว่านี้ให้เปิด
const int LIMIT_OFF = 1800;                 // สูงกว่านี้ให้ปิด (เว้นช่วงกันติดๆ ดับๆ)

struct SystemState {
  int sensor;
  bool outputOn;
};
SystemState state = {0, false};
unsigned long lastSample = 0, lastReport = 0;

void readInputs() {
  long sum = 0;
  for (int i = 0; i < 10; i++) sum += analogRead(SENSOR_PIN);
  state.sensor = sum / 10;                  // เฉลี่ย 10 ครั้ง ลดสัญญาณรบกวน
}

void decide() {
  if (state.sensor < LIMIT_ON)  state.outputOn = true;
  if (state.sensor > LIMIT_OFF) state.outputOn = false;
}

void writeOutputs() {
  digitalWrite(OUTPUT_PIN, state.outputOn);
}

void report() {                             // เพิ่มจอหรือ MQTT ที่ฟังก์ชันนี้
  Serial.printf("sensor=%d output=%d\n", state.sensor, state.outputOn);
}

void setup() {
  Serial.begin(115200);
  pinMode(OUTPUT_PIN, OUTPUT);
}

void loop() {
  unsigned long now = millis();
  if (now - lastSample >= 100) {
    lastSample = now;
    readInputs();
    decide();
    writeOutputs();
  }
  if (now - lastReport >= 1000) {
    lastReport = now;
    report();
  }
}
`,
};
if (typeof module !== "undefined") module.exports = SKETCH;
