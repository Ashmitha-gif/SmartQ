import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  useCallback,
  useRef,
} from 'react';
import {
  DEPARTMENTS,
  DOCTORS,
  HOSPITAL_INFO,
  createInitialTokens,
} from '../data/mockData';
import {
  formatTimeNow,
  generateNextTokenNumber,
  getDepartmentById,
  getDoctorById,
  getTokenQueueMetrics,
} from '../utils/queueUtils';

const TOKENS_STORAGE_KEY = 'smartq_tokens_v1';
const MY_TOKEN_STORAGE_KEY = 'smartq_my_token_id_v1';
const USER_STORAGE_KEY = 'smartq_user_v1';

const QueueContext = createContext(null);

function loadStoredTokens() {
  try {
    const raw = localStorage.getItem(TOKENS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Fallback to initial seed data if localStorage is unavailable or corrupted
  }
  return createInitialTokens();
}

function loadStoredMyTokenId() {
  try {
    return localStorage.getItem(MY_TOKEN_STORAGE_KEY) || null;
  } catch {
    return null;
  }
}

function loadStoredUser() {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function QueueProvider({ children }) {
  const [tokens, setTokens] = useState(loadStoredTokens);
  const tokensRef = useRef(tokens);
  tokensRef.current = tokens;
  const [myTokenId, setMyTokenId] = useState(loadStoredMyTokenId);
  const [user, setUser] = useState(loadStoredUser);
  const [lastActivity, setLastActivity] = useState(
    'Live queue synchronized with CityCare OPD desks.'
  );
  const simCursorRef = useRef(0);

  useEffect(() => {
    try {
      localStorage.setItem(TOKENS_STORAGE_KEY, JSON.stringify(tokens));
    } catch {
      // Ignore storage quota errors
    }
  }, [tokens]);

  useEffect(() => {
    try {
      if (myTokenId) {
        localStorage.setItem(MY_TOKEN_STORAGE_KEY, myTokenId);
      } else {
        localStorage.removeItem(MY_TOKEN_STORAGE_KEY);
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [myTokenId]);

  const myToken = useMemo(
    () => tokens.find((t) => t.id === myTokenId) || null,
    [tokens, myTokenId]
  );

  const bookToken = useCallback(
    ({
      patientName,
      age,
      phone,
      departmentId,
      doctorId,
      date,
      timeSlot,
      reason,
      type = 'Online',
      setAsMine = true,
    }) => {
      const currentTokens = tokensRef.current;
      const tokenNumber = generateNextTokenNumber(currentTokens, departmentId);
      const maxOrder = currentTokens.reduce((max, item) => Math.max(max, item.order ?? 0), 0);
      const hasActiveInConsult = currentTokens.some(
        (t) => t.departmentId === departmentId && t.status === 'In Consultation'
      );
      const hasWaiting = currentTokens.some(
        (t) => t.departmentId === departmentId && t.status === 'Waiting'
      );

      const initialStatus = !hasActiveInConsult && !hasWaiting ? 'In Consultation' : 'Waiting';

      const createdToken = {
        id: `tok-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        tokenNumber,
        patientName: patientName.trim(),
        age: Number(age),
        phone: phone.trim(),
        departmentId,
        doctorId,
        date,
        timeSlot,
        reason: reason.trim(),
        status: initialStatus,
        type,
        createdAt: formatTimeNow(),
        order: maxOrder + 1,
      };

      const nextTokens = [...currentTokens, createdToken];
      const metrics = getTokenQueueMetrics(nextTokens, createdToken);

      setTokens(nextTokens);
      if (setAsMine) {
        setMyTokenId(createdToken.id);
      }
      const dept = getDepartmentById(departmentId);
      setLastActivity(
        `New ${type.toLowerCase()} token ${createdToken.tokenNumber} issued for ${dept.name}.`
      );

      return { token: createdToken, metrics };
    },
    []
  );

  const cancelMyToken = useCallback(() => {
    if (!myTokenId) return;
    setTokens((prev) => {
      const target = prev.find((t) => t.id === myTokenId);
      if (target) {
        setLastActivity(`Token ${target.tokenNumber} was cancelled by patient.`);
      }
      return prev.filter((t) => t.id !== myTokenId);
    });
    setMyTokenId(null);
  }, [myTokenId]);

  const callNextForDoctor = useCallback((doctorId) => {
    const doctor = getDoctorById(doctorId);
    setTokens((prev) => {
      const next = [...prev];
      const currentIdx = next.findIndex(
        (t) => t.doctorId === doctorId && t.status === 'In Consultation'
      );
      if (currentIdx !== -1) {
        next[currentIdx] = { ...next[currentIdx], status: 'Done' };
      }

      const nextWaitingIdx = next
        .map((t, idx) => ({ t, idx }))
        .filter(({ t }) => t.doctorId === doctorId && t.status === 'Waiting')
        .sort((a, b) => (a.t.order ?? 0) - (b.t.order ?? 0))[0]?.idx;

      if (nextWaitingIdx !== undefined) {
        next[nextWaitingIdx] = { ...next[nextWaitingIdx], status: 'In Consultation' };
        setLastActivity(
          `${doctor.name} called ${next[nextWaitingIdx].tokenNumber} into ${doctor.roomNumber}.`
        );
      } else if (currentIdx !== -1) {
        setLastActivity(`${doctor.name} completed consultation for ${next[currentIdx].tokenNumber}.`);
      }
      return next;
    });
  }, []);

  const markDoctorPatientDone = useCallback((tokenId) => {
    setTokens((prev) =>
      prev.map((t) => {
        if (t.id !== tokenId) return t;
        setLastActivity(`Token ${t.tokenNumber} marked as Done.`);
        return { ...t, status: 'Done' };
      })
    );
  }, []);

  const skipDoctorPatient = useCallback((tokenId) => {
    setTokens((prev) => {
      const target = prev.find((t) => t.id === tokenId);
      if (!target) return prev;
      setLastActivity(`Token ${target.tokenNumber} was marked as Skipped.`);

      const updated = prev.map((t) =>
        t.id === tokenId ? { ...t, status: 'Skipped' } : t
      );

      // If the skipped patient was In Consultation, promote next waiting for that doctor if available
      if (target.status === 'In Consultation') {
        const nextWaitingIdx = updated
          .map((t, idx) => ({ t, idx }))
          .filter(({ t }) => t.doctorId === target.doctorId && t.status === 'Waiting')
          .sort((a, b) => (a.t.order ?? 0) - (b.t.order ?? 0))[0]?.idx;
        if (nextWaitingIdx !== undefined) {
          updated[nextWaitingIdx] = {
            ...updated[nextWaitingIdx],
            status: 'In Consultation',
          };
        }
      }
      return updated;
    });
  }, []);

  const recallSkippedPatient = useCallback((tokenId) => {
    setTokens((prev) =>
      prev.map((t) => {
        if (t.id !== tokenId) return t;
        setLastActivity(`Token ${t.tokenNumber} was moved back to Waiting queue.`);
        return { ...t, status: 'Waiting' };
      })
    );
  }, []);

  // Auto-simulation: moves one department's queue forward by one step
  const advanceQueueSimulation = useCallback(() => {
    const prev = tokensRef.current;
    const deptOrder = DEPARTMENTS.map((d) => d.id);
    const startCursor = simCursorRef.current;

    for (let offset = 0; offset < deptOrder.length; offset += 1) {
      const deptId = deptOrder[(startCursor + offset) % deptOrder.length];
      const currentIdx = prev.findIndex(
        (t) => t.departmentId === deptId && t.status === 'In Consultation'
      );
      const nextWaitingIdx = prev
        .map((t, idx) => ({ t, idx }))
        .filter(({ t }) => t.departmentId === deptId && t.status === 'Waiting')
        .sort((a, b) => (a.t.order ?? 0) - (b.t.order ?? 0))[0]?.idx;

      if (currentIdx !== -1 || nextWaitingIdx !== undefined) {
        const updated = [...prev];
        if (currentIdx !== -1) {
          updated[currentIdx] = { ...updated[currentIdx], status: 'Done' };
        }
        const dept = getDepartmentById(deptId);
        if (nextWaitingIdx !== undefined) {
          updated[nextWaitingIdx] = {
            ...updated[nextWaitingIdx],
            status: 'In Consultation',
          };
          setLastActivity(
            `Auto-update: ${dept.name} now serving ${updated[nextWaitingIdx].tokenNumber}.`
          );
        } else if (currentIdx !== -1) {
          setLastActivity(
            `Auto-update: ${dept.name} completed ${updated[currentIdx].tokenNumber}.`
          );
        }
        simCursorRef.current = (startCursor + offset + 1) % deptOrder.length;
        setTokens(updated);
        return;
      }
    }
  }, []);

  const resetDemoQueue = useCallback(() => {
    const fresh = createInitialTokens();
    setTokens(fresh);
    setMyTokenId(null);
    simCursorRef.current = 0;
    setLastActivity('Demo queue reset to initial CityCare Hospital morning schedule.');
  }, []);

  const login = useCallback((email) => {
    const nextUser = { email };
    setUser(nextUser);
    try {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(nextUser));
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    try {
      localStorage.removeItem(USER_STORAGE_KEY);
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const stats = useMemo(() => {
    const totalToday = tokens.length;
    const waitingCount = tokens.filter((t) => t.status === 'Waiting').length;
    const inConsultationCount = tokens.filter((t) => t.status === 'In Consultation').length;
    const completedCount = tokens.filter((t) => t.status === 'Done').length;
    const skippedCount = tokens.filter((t) => t.status === 'Skipped').length;
    const activeInQueue = waitingCount + inConsultationCount;
    const availableDoctors = DOCTORS.filter((d) => d.availability === 'Available').length;

    const waitingTokens = tokens.filter((t) => t.status === 'Waiting');
    const avgWait =
      waitingTokens.length > 0
        ? Math.round(
            waitingTokens.reduce(
              (acc, t) => acc + getTokenQueueMetrics(tokens, t).estimatedWaitMinutes,
              0
            ) / waitingTokens.length
          )
        : HOSPITAL_INFO.avgMinutesPerPatient;

    return {
      totalToday,
      waitingCount,
      inConsultationCount,
      completedCount,
      skippedCount,
      activeInQueue,
      availableDoctors,
      totalDoctors: DOCTORS.length,
      totalDepartments: DEPARTMENTS.length,
      avgWait,
    };
  }, [tokens]);

  const value = {
    tokens,
    myToken,
    myTokenId,
    user,
    stats,
    lastActivity,
    bookToken,
    cancelMyToken,
    callNextForDoctor,
    markDoctorPatientDone,
    skipDoctorPatient,
    recallSkippedPatient,
    advanceQueueSimulation,
    resetDemoQueue,
    login,
    logout,
  };

  return <QueueContext.Provider value={value}>{children}</QueueContext.Provider>;
}

export function useQueue() {
  const ctx = useContext(QueueContext);
  if (!ctx) {
    throw new Error('useQueue must be used within a QueueProvider');
  }
  return ctx;
}
