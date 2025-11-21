import { toast } from "react-toastify";

const showErrorMessage = (title, message, duration = 3000) => {
  toast.error(`${title}: ${message}`, { autoClose: duration });
};

const showSuccessMessage = (title, message, duration = 2000) => {
  toast.success(`${title}: ${message}`, { autoClose: duration });
};

const Notification = { showErrorMessage, showSuccessMessage };
export default Notification;
