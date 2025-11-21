import essilogo from "../../assets/images/essi-logo.png";
import becillogo from "../../assets/images/becil.png";
import vmslogo from "../../assets/images/vms-logo.png";

const Footer = () => {
  return (
    <div className="py-2 px-4 w-full bg-gray-100 flex justify-center items-center flex-shrink-0" style={{ boxShadow: "rgba(0, 0, 0, 0.24) 0px 3px 8px" }}>
      <div className="footer-text flex items-center" style={{ width: "80px" }}>
        <img className="w-full" src={vmslogo} alt="Suraksha Logo" />
      </div>
    </div>
  );
};

export default Footer;
