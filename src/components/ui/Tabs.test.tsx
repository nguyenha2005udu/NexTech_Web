import { render, screen } from "@testing-library/react";
import { useState } from "react";
import { setupUser } from "@/lib/test-utils";
import { Tabs } from "./Tabs";

function Sample({ forceMount = false }: { forceMount?: boolean }) {
  return (
    <Tabs defaultValue="a">
      <Tabs.List label="Mẫu">
        <Tabs.Tab value="a">Tab A</Tabs.Tab>
        <Tabs.Tab value="b">Tab B</Tabs.Tab>
        <Tabs.Tab value="c" disabled>
          Tab C
        </Tabs.Tab>
        <Tabs.Tab value="d">Tab D</Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel value="a">Nội dung A</Tabs.Panel>
      <Tabs.Panel value="b" forceMount={forceMount}>
        Nội dung B
      </Tabs.Panel>
      <Tabs.Panel value="c">Nội dung C</Tabs.Panel>
      <Tabs.Panel value="d">Nội dung D</Tabs.Panel>
    </Tabs>
  );
}

describe("Tabs (compound component)", () => {
  it("mở sẵn tab defaultValue, panel gắn đúng với tab của nó", () => {
    render(<Sample />);
    const tab = screen.getByRole("tab", { name: "Tab A", selected: true });
    expect(screen.getByRole("tabpanel", { name: "Tab A" })).toHaveTextContent("Nội dung A");
    expect(tab).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("tab", { name: "Tab B" })).toHaveAttribute("tabindex", "-1");
  });

  it("bấm tab khác thì đổi panel đang hiện", async () => {
    const user = setupUser();
    render(<Sample />);
    await user.click(screen.getByRole("tab", { name: "Tab B" }));
    expect(screen.getByRole("tab", { name: "Tab B", selected: true })).toBeInTheDocument();
    expect(screen.getByRole("tabpanel", { name: "Tab B" })).toHaveTextContent("Nội dung B");
    expect(screen.queryByRole("tabpanel", { name: "Tab A" })).not.toBeInTheDocument();
  });

  it("panel chưa mở thì chưa render nội dung, forceMount thì có sẵn", () => {
    const { unmount } = render(<Sample />);
    expect(screen.queryByText("Nội dung B")).not.toBeInTheDocument();
    unmount();
    render(<Sample forceMount />);
    expect(screen.getByText("Nội dung B")).not.toBeVisible();
  });

  it("panel đã mở thì giữ nội dung khi chuyển sang tab khác", async () => {
    const user = setupUser();
    render(<Sample />);
    await user.click(screen.getByRole("tab", { name: "Tab B" }));
    await user.click(screen.getByRole("tab", { name: "Tab A" }));
    expect(screen.getByText("Nội dung B")).not.toBeVisible();
  });

  it("mũi tên phải/trái chuyển tab và bỏ qua tab bị vô hiệu", async () => {
    const user = setupUser();
    render(<Sample />);
    await user.click(screen.getByRole("tab", { name: "Tab A" }));
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: "Tab B", selected: true })).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: "Tab D", selected: true })).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: "Tab A", selected: true })).toHaveFocus();
    await user.keyboard("{ArrowLeft}");
    expect(screen.getByRole("tab", { name: "Tab D", selected: true })).toHaveFocus();
  });

  it("Home/End về tab đầu/cuối", async () => {
    const user = setupUser();
    render(<Sample />);
    await user.click(screen.getByRole("tab", { name: "Tab B" }));
    await user.keyboard("{End}");
    expect(screen.getByRole("tab", { name: "Tab D", selected: true })).toHaveFocus();
    await user.keyboard("{Home}");
    expect(screen.getByRole("tab", { name: "Tab A", selected: true })).toHaveFocus();
  });

  it("controlled: cha giữ tab đang mở qua value/onValueChange", async () => {
    const user = setupUser();
    const onChange = jest.fn();
    function Controlled() {
      const [value, setValue] = useState("a");
      return (
        <>
          <p>Đang mở: {value}</p>
          <Tabs
            defaultValue="a"
            value={value}
            onValueChange={(v) => {
              onChange(v);
              setValue(v);
            }}
          >
            <Tabs.List label="Mẫu">
              <Tabs.Tab value="a">Tab A</Tabs.Tab>
              <Tabs.Tab value="b">Tab B</Tabs.Tab>
            </Tabs.List>
            <Tabs.Panel value="a">Nội dung A</Tabs.Panel>
            <Tabs.Panel value="b">Nội dung B</Tabs.Panel>
          </Tabs>
        </>
      );
    }
    render(<Controlled />);
    await user.click(screen.getByRole("tab", { name: "Tab B" }));
    expect(onChange).toHaveBeenCalledWith("b");
    expect(screen.getByText("Đang mở: b")).toBeInTheDocument();
  });

  it("dùng Tabs.Tab ngoài <Tabs> thì báo lỗi rõ ràng", () => {
    const spy = jest.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Tabs.Tab value="a">Lạc</Tabs.Tab>)).toThrow("<Tabs.Tab> phải nằm trong <Tabs>");
    spy.mockRestore();
  });
});
