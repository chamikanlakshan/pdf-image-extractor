
import { useState, useEffect } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { Button, Image, SimpleGrid, Box, Flex, Center, CloseButton, VStack, Text, HStack  } from "@chakra-ui/react"
import { LuImageDown, LuUpload } from "react-icons/lu"


pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;


function App() {

  const [images, setImages] = useState([])
  const [mode, setMode] = useState("images")
  const [pdfDoc, setPdfDoc] = useState(null)

  async function handleFileChange(event) {
  const file = event.target.files[0]
  if (!file) return;
  const buffer = await file.arrayBuffer()
  const pdfData = new Uint8Array(buffer)
  const loadedPdf = await pdfjsLib.getDocument({ data: pdfData }).promise
  setPdfDoc(loadedPdf)
  event.target.value = ""


}

      useEffect (() =>{
        if (!pdfDoc) return;

        async function processPdf() {
         setImages([])
    for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
        const page = await pdfDoc.getPage(pageNum)
        if (mode === "pages") {
        const viewport = page.getViewport({ scale: 2 })
        const canvas = document.createElement("canvas")
        canvas.width = viewport.width
        canvas.height = viewport.height
        const ctx = canvas.getContext("2d")
        await page.render({ canvasContext: ctx, viewport }).promise
        canvas.toBlob((blob) => {
        const imageUrl = URL.createObjectURL(blob)
        setImages ((prev) => [...prev, imageUrl]
        )})
        }
        else {
                  const operatorList = await page.getOperatorList()
        for (let i = 0; i < operatorList.fnArray.length; i++) {
          if (operatorList.fnArray[i] === pdfjsLib.OPS.paintImageXObject || operatorList.fnArray[i] === pdfjsLib.OPS.paintJpegXObject) {
            console.log(operatorList.argsArray[i][0])
            const imgName = operatorList.argsArray[i][0]
            page.objs.get(imgName, (img) => {
              const canvas = document.createElement("canvas")
              canvas.width = img.width
              canvas.height = img.height
              console.log(img)
              const ctx =canvas.getContext("2d")
              ctx.drawImage(img.bitmap, 0, 0)
              canvas.toBlob((blob) => {
                 const imageUrl = URL.createObjectURL(blob)
                 setImages ((prev) => [...prev, imageUrl]
              )})
            })
          }
        }
        }
        
        }
      }
    processPdf();
    }, [pdfDoc, mode]);

  return (
    <>
    
     <input type="file" id="pdf" name="file" accept=".pdf" multiple onChange={handleFileChange} style={{ display: "none" }}/>
     {!pdfDoc ? (
      <Flex directions="columnn" justify="center" align="center" minH="100vh" w="100%">
    <Center>
    <Box
    as="label"
    htmlFor="pdf"
    w="100%"
    p={100}
    maxW="500px"
    borderWidth="2px"
    borderStyle="dashed"
    borderColor="black.800"
    borderRadius="xl"
    textAlign="center"
    cursor="pointer"
    _hover={{ borderColor: "blue.400", bg: "blue.50" }}>
      <VStack>
      <LuUpload color="blue"/><Text fontWeight="semibold">Click to upload a PDF</Text>
      <Text fontSize="sm" color="gray.500">Supports multi-page PDF files</Text>
    </VStack>
    </Box>
      </Center> </Flex> ) : (
       <>
       <Box>
        <Center>
        <HStack>
    <select name="images" id="Images" value={mode} onChange={(e) => setMode(e.target.value)}>
      <option value="images">Images</option>
      <option value="pages">Pages</option>
    </select>
    </HStack>
    </Center>
    </Box>
      <CloseButton onClick={() => { setPdfDoc(null); setImages([]); }}/>
      <Flex wrap="wrap" justify="center">
                    {images.map((url, index) => (
                    <Box key={url} borderWidth="1px" borderRadius="md" p={3}>
                      <Image mx="auto" src={url} fit="contain" w="100%" maxH="260px" mb={3}/>
                      <Button color="blue" w="100%" variant="outline">
                        <LuImageDown/>
                        <a href={url} download={`image-${index + 1}.png`}>
                      Download
                      </a>
                      </Button>
                    </Box>))}
          </Flex>
          </> 
      )}
     
     
</>
    )
  
}

export default App
