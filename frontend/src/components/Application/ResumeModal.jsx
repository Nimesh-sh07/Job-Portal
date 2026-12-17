import React, { useEffect } from "react";
import { AiOutlineClose } from "react-icons/ai";
import "./ResumeModal.css";

const ResumeModal = ({ imageUrl, onClose }) => {
  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [onClose]);

  return (
    <div className="cc-resume-modal" onClick={onClose} role="dialog" aria-modal="true">
      <div className="cc-modal-content" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="cc-modal-close" onClick={onClose} aria-label="Close modal">
          <AiOutlineClose />
        </button>
        <img src={imageUrl} alt="Resume preview" />
      </div>
    </div>
  );
};

export default ResumeModal;
