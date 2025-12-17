import os
import re
import csv
import json
import base64
from pathlib import Path
from datetime import datetime
from typing import List

import cv2
import numpy as np
import face_recognition
from fastapi import FastAPI, Request
from fastapi.responses import StreamingResponse, HTMLResponse
from fastapi.templating import Jinja2Templates
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel


app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://127.0.0.1:5173", "http://localhost:5173"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/static", StaticFiles(directory="static"), name="static")
templates = Jinja2Templates(directory="templates")


ATTENDANCE_FILE = Path("attendance.csv")
FACES_DIR = Path("static/faces")
EMPLOYEES_FILE = Path("data/employees.json")

known_face_encodings: List[np.ndarray] = []
known_face_names: List[str] = []
employees_store: List[dict] = []


class ImagePayload(BaseModel):
    image: str


class EmployeeIn(BaseModel):
    name: str
    position: str
    image: str


class EmployeeOut(BaseModel):
    id: int
    name: str
    position: str
    joined: str
    image: str


def decode_data_url(data_url: str) -> bytes:
    header, b64data = data_url.split(",", 1)
    return base64.b64decode(b64data)


def safe_slug(name: str) -> str:
    s = re.sub(r"[^A-Za-z0-9]+", "_", name).strip("_")
    return s or "employee"


def load_employees() -> None:
    EMPLOYEES_FILE.parent.mkdir(parents=True, exist_ok=True)
    if EMPLOYEES_FILE.exists():
        try:
            with open(EMPLOYEES_FILE, "r", encoding="utf-8") as f:
                data = json.load(f)
        except Exception:
            data = []
    else:
        data = []
    employees_store.clear()
    employees_store.extend(data)


def save_employees() -> None:
    EMPLOYEES_FILE.parent.mkdir(parents=True, exist_ok=True)
    with open(EMPLOYEES_FILE, "w", encoding="utf-8") as f:
        json.dump(employees_store, f, ensure_ascii=False, indent=2)


def load_known_faces() -> None:
    global known_face_encodings, known_face_names
    known_face_encodings = []
    known_face_names = []

    if not FACES_DIR.exists():
        return

    for filename in os.listdir(FACES_DIR):
        if filename.lower().endswith((".png", ".jpg", ".jpeg")):
            path = FACES_DIR / filename
            image = face_recognition.load_image_file(str(path))
            try:
                encoding = face_recognition.face_encodings(image)[0]
                known_face_encodings.append(encoding)

                name = os.path.splitext(filename)[0]
                m = re.match(r"^(.*?)(?:_\d+)?$", name)
                name_only = m.group(1) if m else name
                known_face_names.append(name_only)
            except IndexError:
                # no face found in this file, skip
                continue


def initialize_attendance_csv() -> None:
    if not ATTENDANCE_FILE.exists():
        with open(ATTENDANCE_FILE, mode="w", newline="", encoding="utf-8") as file:
            writer = csv.writer(file)
            writer.writerow(["Name", "Time", "Date"])


def mark_attendance(name: str) -> None:
    now = datetime.now()
    date_str = now.strftime("%Y-%m-%d")
    time_str = now.strftime("%H:%M:%S")

    already_marked = False
    if ATTENDANCE_FILE.exists():
        with open(ATTENDANCE_FILE, mode="r", encoding="utf-8") as file:
            reader = csv.reader(file)
            for row in reader:
                if row and row[0] == name and row[2] == date_str:
                    already_marked = True
                    break

    if not already_marked:
        with open(ATTENDANCE_FILE, mode="a", newline="", encoding="utf-8") as file:
            writer = csv.writer(file)
            writer.writerow([name, time_str, date_str])


def gen_frames():
    camera = cv2.VideoCapture(0)
    if not camera.isOpened():
        return

    try:
        while True:
            success, frame = camera.read()
            if not success:
                break

            small_frame = cv2.resize(frame, (0, 0), fx=0.25, fy=0.25)
            rgb_small_frame = np.ascontiguousarray(small_frame[:, :, ::-1])

            face_locations = face_recognition.face_locations(rgb_small_frame)
            face_encodings = face_recognition.face_encodings(
                rgb_small_frame, face_locations
            )

            face_names = []
            for face_encoding in face_encodings:
                matches = face_recognition.compare_faces(
                    known_face_encodings, face_encoding, tolerance=0.5
                )
                name = "Unknown"
                face_distances = face_recognition.face_distance(
                    known_face_encodings, face_encoding
                )
                if len(face_distances) > 0:
                    best_match_index = int(np.argmin(face_distances))
                    if matches[best_match_index]:
                        name = known_face_names[best_match_index]
                        mark_attendance(name)
                face_names.append(name)

            for (top, right, bottom, left), name in zip(face_locations, face_names):
                top *= 4
                right *= 4
                bottom *= 4
                left *= 4

                padding = 20
                top = max(0, top - padding)
                right = min(frame.shape[1], right + padding)
                bottom = min(frame.shape[0], bottom + padding)
                left = max(0, left - padding)

                cv2.rectangle(frame, (left, top), (right, bottom), (0, 255, 0), 2)
                cv2.rectangle(
                    frame, (left, bottom - 35), (right, bottom), (0, 255, 0), cv2.FILLED
                )
                font = cv2.FONT_HERSHEY_DUPLEX
                cv2.putText(
                    frame, name, (left + 6, bottom - 6), font, 1.0, (255, 255, 255), 1
                )

            ret, buffer = cv2.imencode(".jpg", frame)
            if not ret:
                break
            frame_bytes = buffer.tobytes()
            yield (
                b"--frame\r\nContent-Type: image/jpeg\r\n\r\n" + frame_bytes + b"\r\n"
            )
    finally:
        camera.release()


load_known_faces()
initialize_attendance_csv()
load_employees()


@app.get("/", response_class=HTMLResponse)
async def index(request: Request):
    return templates.TemplateResponse("index.html", {"request": request})


@app.get("/video_feed")
async def video_feed():
    return StreamingResponse(
        gen_frames(), media_type="multipart/x-mixed-replace; boundary=frame"
    )


@app.get("/attendance")
async def get_attendance():
    result = []
    if ATTENDANCE_FILE.exists():
        with open(ATTENDANCE_FILE, mode="r", encoding="utf-8") as file:
            reader = csv.reader(file)
            next(reader, None)
            for row in reader:
                if row:
                    result.append({"name": row[0], "time": row[1], "date": row[2]})
    return result


@app.post("/api/mark-attendance")
async def mark_attendance_from_image(payload: ImagePayload):
    try:
        img_bytes = decode_data_url(payload.image)
        nparr = np.frombuffer(img_bytes, np.uint8)
        frame = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        if frame is None:
            return {"success": False, "reason": "bad_image", "message": "Invalid image"}

        rgb = np.ascontiguousarray(frame[:, :, ::-1])
        face_locations = face_recognition.face_locations(rgb)
        face_encodings = face_recognition.face_encodings(rgb, face_locations)

        if not face_encodings:
            return {
                "success": False,
                "reason": "no_face",
                "message": "No face detected",
            }

        name = "Unknown"
        matched = False

        for face_encoding in face_encodings:
            matches = face_recognition.compare_faces(
                known_face_encodings, face_encoding, tolerance=0.5
            )
            face_distances = face_recognition.face_distance(
                known_face_encodings, face_encoding
            )
            if len(face_distances) > 0:
                best_match_index = int(np.argmin(face_distances))
                if matches[best_match_index]:
                    name = known_face_names[best_match_index]
                    matched = True
                    mark_attendance(name)
                    break

        if matched:
            return {"success": True, "name": name}
        else:
            return {
                "success": False,
                "reason": "unknown",
                "name": "Unknown",
                "message": "Face not recognized",
            }

    except Exception as e:
        return {"success": False, "reason": "exception", "message": str(e)}


@app.get("/api/employees")
async def list_employees():
    return {"employees": employees_store}


@app.post("/api/employees")
async def create_employee(emp: EmployeeIn):
    try:
        img_bytes = decode_data_url(emp.image)
        nparr = np.frombuffer(img_bytes, np.uint8)
        frame = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        if frame is None:
            return {"success": False, "message": "Invalid image"}

        FACES_DIR.mkdir(parents=True, exist_ok=True)
        ts = datetime.now().strftime("%Y%m%d%H%M%S")
        slug = safe_slug(emp.name)
        filename = f"{slug}_{ts}.jpg"
        out_path = FACES_DIR / filename

        ok = cv2.imwrite(str(out_path), frame)
        if not ok:
            return {"success": False, "message": "Failed to save image"}

        new_emp = {
            "id": int(datetime.now().timestamp() * 1000),
            "name": emp.name,
            "position": emp.position,
            "joined": datetime.now().strftime("%Y-%m-%d %H:%M"),
            "image": f"/static/faces/{filename}",
        }

        employees_store.insert(0, new_emp)
        save_employees()
        load_known_faces()

        return {"success": True, "employee": new_emp}
    except Exception as e:
        return {"success": False, "message": str(e)}
