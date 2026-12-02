import mongoose from "mongoose";
import { ALL_SIZES } from "../utils/sizes.js";

export const SIZES = ALL_SIZES;

 
const Cartschema = new mongoose.Schema(
    {
        user:{
            type:mongoose.Schema.Types.ObjectId,
            ref:"User",
            required:true,
            unique:true,
        },

        items:[
            {
                productId:{
                    type: String,
                    required:true
                },
                size:{                                  // NEW
                    type: String,
                    enum: SIZES,
                    default: "M"
                },
                quantity:{
                    type: Number,
                    required:true,
                    min:1,
                    default:1
                }
            }
        ]
},
    {timestamps:true}
);

const Cart = mongoose.model("Cart",Cartschema);

export default Cart;