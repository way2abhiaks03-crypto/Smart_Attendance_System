import React, { useState, useRef, useEffect } from "react";
import { Camera, CheckCircle } from "lucide-react";
import { markAttendance } from "../lib/api";
import { getAttendance } from "../lib/api";

export default function LandingPage() {
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [recognizedName, setRecognizedName] = useState(null);
  const [attendance, setAttendance] = useState([]);
  const [errorMsg, setErrorMsg] = useState("");
  const [status, setStatus] = useState("idle"); // idle, scanning, success, error
  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    let stream = null;
    if (isCameraOpen) {
      const startCamera = async () => {
        try {
          stream = await navigator.mediaDevices.getUserMedia({ video: true });
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
          }
        } catch (err) {
          console.error("Error accessing camera:", err);
          setStatus("error");
        }
      };
      startCamera();
    }
    return () => {
      if (stream) stream.getTracks().forEach((track) => track.stop());
    };
  }, [isCameraOpen]);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await getAttendance();
        setAttendance(data || []);

        // compute unique names for today
        const today = new Date().toISOString().split("T")[0]; // YYYY-MM-DD
        const names = new Set(
          (data || []).filter((r) => r.date === today).map((r) => r.name)
        );
      } catch (e) {
        console.error(e);
      }
    };
    load();
  }, []);

  const refreshAttendance = async () => {
    try {
      const data = await getAttendance();
      setAttendance(data || []);
    } catch (e) {
      console.error(e);
    }
  };

  const captureAndVerify = async () => {
    setStatus("scanning");
    setErrorMsg("");
    if (videoRef.current && canvasRef.current) {
      const context = canvasRef.current.getContext("2d");
      context.drawImage(videoRef.current, 0, 0, 640, 480);
      const imageSrc = canvasRef.current.toDataURL("image/jpeg");

      try {
        const res = await markAttendance(imageSrc);
        if (res?.success && res?.name && res.name !== "Unknown") {
          setRecognizedName(res.name);

          // REFRESH recent attendance immediately
          await refreshAttendance();

          setStatus("success");
          setTimeout(() => {
            setIsCameraOpen(false);
            setStatus("idle");
            setRecognizedName(null);
          }, 3000);
        } else {
          // backend provides message and reason
          setErrorMsg(res?.message || "Not recognized");
          setRecognizedName(res?.name || null);
          setStatus("error");
        }
      } catch (e) {
        console.error(e);
        setErrorMsg("Unexpected error while marking attendance");
        setStatus("error");
      }
    }
  };

  return (
    <>
      <div className="flex flex-col items-center justify-center pt-10 sm:pt-20">
        <div className="text-center mb-10">
          <h1 className="text-4xl font-extrabold text-slate-900 mb-4">
            Mark Your Attendance
          </h1>
          <p className="text-lg text-slate-600 max-w-2xl mx-auto">
            Look at the camera to verify your identity. The system uses facial
            recognition to log your daily attendance.
          </p>
        </div>

        <div className="bg-white p-4 rounded-2xl shadow-xl border border-slate-100 max-w-2xl w-full">
          {!isCameraOpen ? (
            <div className="aspect-video bg-slate-100 rounded-xl flex flex-col items-center justify-center border-2 border-dashed border-slate-300">
              <div className="bg-indigo-100 p-4 rounded-full mb-4">
                <Camera className="w-10 h-10 text-indigo-600" />
              </div>
              <button
                onClick={() => setIsCameraOpen(true)}
                className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg transition-all shadow-md hover:shadow-lg transform hover:-translate-y-0.5"
              >
                Open Camera
              </button>
            </div>
          ) : (
            <div className="relative overflow-hidden rounded-xl bg-black aspect-video">
              {status === "success" ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-green-500/90 z-20">
                  <CheckCircle className="w-20 h-20 text-white mb-4" />
                  <h3 className="text-2xl font-bold text-white">
                    Attendance Marked!
                  </h3>
                  <p className="text-white/90">
                    {recognizedName && recognizedName !== "Unknown"
                      ? `Welcome back, ${recognizedName}.`
                      : "Welcome back."}
                  </p>
                </div>
              ) : status === "error" ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-red-600/90 z-20 px-6 text-center">
                  <svg
                    className="w-16 h-16 text-white mb-4"
                    viewBox="0 0 24 24"
                    fill="none"
                  >
                    <path
                      d="M12 9v4m0 4h.01M10.29 3.86l-7.5 13A1 1 0 003.61 19h16.78a1 1 0 00.86-1.5l-7.5-13a1 1 0 00-1.72 0z"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <h3 className="text-xl font-bold text-white mb-1">
                    Not Marked
                  </h3>
                  <p className="text-white/90">
                    {errorMsg || "Face not recognized"}
                  </p>
                </div>
              ) : (
                <>
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    className={`w-full h-full object-cover transform scale-x-[-1] ${
                      status === "scanning" ? "opacity-50" : ""
                    }`}
                  />
                  <canvas
                    ref={canvasRef}
                    width="640"
                    height="480"
                    className="hidden"
                  />

                  <div className="absolute bottom-6 left-0 right-0 flex justify-center gap-4 z-10">
                    <button
                      onClick={() => setIsCameraOpen(false)}
                      className="px-6 py-2 bg-slate-800/80 hover:bg-slate-900 text-white rounded-full backdrop-blur-sm transition-colors"
                      disabled={status === "scanning"}
                    >
                      Cancel
                    </button>
                    <button
                      onClick={captureAndVerify}
                      disabled={status === "scanning"}
                      className="px-8 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-full shadow-lg flex items-center gap-2"
                    >
                      {status === "scanning" ? (
                        "Processing..."
                      ) : (
                        <>
                          <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse" />{" "}
                          Capture
                        </>
                      )}
                    </button>
                  </div>

                  <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                    <div className="w-64 h-64 border-2 border-white/50 rounded-3xl relative">
                      <div className="absolute top-0 left-0 w-6 h-6 border-t-4 border-l-4 border-indigo-500 -mt-1 -ml-1 rounded-tl-lg"></div>
                      <div className="absolute top-0 right-0 w-6 h-6 border-t-4 border-r-4 border-indigo-500 -mt-1 -mr-1 rounded-tr-lg"></div>
                      <div className="absolute bottom-0 left-0 w-6 h-6 border-b-4 border-l-4 border-indigo-500 -mb-1 -ml-1 rounded-bl-lg"></div>
                      <div className="absolute bottom-0 right-0 w-6 h-6 border-b-4 border-r-4 border-indigo-500 -mb-1 -mr-1 rounded-br-lg"></div>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
      <div className="max-w-5xl mt-12 mx-auto">
        <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
          <h4 className="text-sm font-semibold text-slate-700 mb-3">
            Recent Attendance
          </h4>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="py-2 px-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    Name
                  </th>
                  <th className="py-2 px-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    Time
                  </th>
                  <th className="py-2 px-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    Date
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(attendance || [])
                  .slice(-10)
                  .reverse()
                  .map((r, idx) => (
                    <tr key={idx} className="hover:bg-slate-50">
                      <td className="py-2 px-3 text-sm text-slate-800">
                        {r.name}
                      </td>
                      <td className="py-2 px-3 text-sm text-slate-600">
                        {r.time}
                      </td>
                      <td className="py-2 px-3 text-sm text-slate-600">
                        {r.date}
                      </td>
                    </tr>
                  ))}
                {(!attendance || attendance.length === 0) && (
                  <tr>
                    <td
                      className="py-3 px-3 text-sm text-slate-500"
                      colSpan={3}
                    >
                      No attendance yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
